import { config } from '../../../services/config';
import { listSavedTrips } from '../../cost-calculator/services/costCalculatorService';
import {
  CostCalculatorPersistenceError,
  SupabaseAuthRequiredError,
  SupabaseNotConfiguredError,
  ValidationError,
  supabaseRestRequest,
} from '../../cost-calculator/services/supabaseRest';
import { buildUserDocumentPath, validateDocumentUpload, validateIncidentForm } from '../utils/helpDeskUtils';

const DOCUMENT_BUCKET = 'travel-documents';

export { listSavedTrips };

function assertStorageAuth(session, runtimeConfig = config) {
  if (!runtimeConfig?.isSupabaseConfigured) {
    throw new SupabaseNotConfiguredError();
  }
  if (!session?.accessToken || !session?.user?.id) {
    throw new SupabaseAuthRequiredError('Sign in with your Supabase account to access your private Document Vault.');
  }
  return {
    baseUrl: runtimeConfig.supabaseUrl.replace(/\/+$/, ''),
    anonKey: runtimeConfig.supabaseAnonKey,
    accessToken: session.accessToken,
    userId: session.user.id,
  };
}

// ---------------------------------------------------------------------------
// Emergency Contacts (Public Read-Only for Published Official Contacts)
// ---------------------------------------------------------------------------

export async function fetchEmergencyContacts({
  country = '',
  category = '',
  signal,
  runtimeConfig,
} = {}) {
  const query = [
    ['select', '*'],
    ['is_published', 'eq.true'],
    ['order', 'country.asc,category.asc'],
  ];
  if (country) query.push(['country', `ilike.*${country.trim()}*`]);
  if (category) query.push(['category', `eq.${category}`]);

  const rows = await supabaseRestRequest('emergency_contacts', {
    method: 'GET',
    query,
    requireAuth: false,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

// ---------------------------------------------------------------------------
// Travel Incidents (Private Owner-Scoped CRUD)
// ---------------------------------------------------------------------------

export async function listMyIncidents(session, { signal, runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('travel_incidents', {
    method: 'GET',
    query: { select: '*', order: 'created_at.desc' },
    session,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createTravelIncident(session, input, { runtimeConfig } = {}) {
  const errors = validateIncidentForm(input);
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(Object.values(errors)[0], errors);
  }

  // Always force initial status = 'submitted'; DB trigger also enforces ownership & status.
  const body = {
    trip_id: input.trip_id || input.tripId || null,
    category: input.category,
    title: String(input.title).trim(),
    description: String(input.description).trim(),
    country: String(input.country).trim(),
    city: String(input.city || '').trim(),
    incident_date: input.incident_date || input.incidentDate,
    severity: input.severity || 'medium',
    preferred_contact_method: input.preferred_contact_method || input.preferredContactMethod || 'email',
    status: 'submitted',
    attachment_document_id: input.attachment_document_id || null,
  };
  if (input.client_request_id) {
    body.client_request_id = String(input.client_request_id).trim();
  }

  const rows = await supabaseRestRequest('travel_incidents', {
    method: 'POST',
    body,
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updateTravelIncident(session, incidentId, patch, { runtimeConfig } = {}) {
  const allowed = {};
  if (patch.additional_updates !== undefined) {
    allowed.additional_updates = String(patch.additional_updates).slice(0, 4000);
  }
  if (patch.status === 'closed' || patch.status === 'awaiting_information') {
    allowed.status = patch.status;
  }

  const rows = await supabaseRestRequest('travel_incidents', {
    method: 'PATCH',
    query: { id: `eq.${incidentId}` },
    body: allowed,
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

// ---------------------------------------------------------------------------
// Private Travel Document Vault (Metadata + Private Supabase Storage)
// ---------------------------------------------------------------------------

export async function listMyDocuments(session, { signal, runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('travel_documents', {
    method: 'GET',
    query: { select: '*', order: 'created_at.desc' },
    session,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

/**
 * Uploads a validated file to the private `travel-documents` bucket under
 * `<user_id>/<timestamp>-<rand>-<safe_name>`, then saves metadata row.
 * If metadata insert fails, performs best-effort cleanup of the uploaded object.
 */
export async function uploadTravelDocument(
  session,
  { file, documentName, category, tripId = null },
  { runtimeConfig = config } = {}
) {
  const errors = validateDocumentUpload({ file, documentName, category });
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(Object.values(errors)[0], errors);
  }

  const { baseUrl, anonKey, accessToken, userId } = assertStorageAuth(session, runtimeConfig);
  const storagePath = buildUserDocumentPath(userId, file.name);
  const encodedPath = storagePath.split('/').map(encodeURIComponent).join('/');

  const uploadRes = await fetch(`${baseUrl}/storage/v1/object/${DOCUMENT_BUCKET}/${encodedPath}`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': file.type,
      'x-upsert': 'false',
    },
    body: file,
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => '');
    throw new CostCalculatorPersistenceError(
      errText ? `Document upload failed (HTTP ${uploadRes.status}).` : `Storage upload failed (${uploadRes.status}).`,
      { code: 'STORAGE_UPLOAD_FAILED', status: uploadRes.status }
    );
  }

  try {
    const rows = await supabaseRestRequest('travel_documents', {
      method: 'POST',
      body: {
        trip_id: tripId || null,
        document_name: String(documentName).trim(),
        category,
        storage_bucket: DOCUMENT_BUCKET,
        storage_path: storagePath,
        mime_type: file.type,
        file_size_bytes: file.size,
      },
      session,
      prefer: 'return=representation',
      runtimeConfig,
    });
    return Array.isArray(rows) ? rows[0] : rows;
  } catch (dbErr) {
    // Compensating cleanup of private storage object so orphaned files aren't left behind.
    await fetch(`${baseUrl}/storage/v1/object/${DOCUMENT_BUCKET}/${encodedPath}`, {
      method: 'DELETE',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
    }).catch(() => {});
    throw dbErr;
  }
}

/**
 * Generates a short-lived private signed URL (default 60 seconds). Never creates public URLs.
 */
export async function createDocumentSignedUrl(
  session,
  storagePath,
  { expiresInSeconds = 60, runtimeConfig = config } = {}
) {
  const { baseUrl, anonKey, accessToken, userId } = assertStorageAuth(session, runtimeConfig);
  if (!String(storagePath || '').startsWith(`${userId}/`)) {
    throw new CostCalculatorPersistenceError('Access denied to document outside your account path.', {
      code: 'RLS_FORBIDDEN',
      status: 403,
    });
  }

  const encodedPath = storagePath.split('/').map(encodeURIComponent).join('/');
  const res = await fetch(`${baseUrl}/storage/v1/object/sign/${DOCUMENT_BUCKET}/${encodedPath}`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ expiresIn: expiresInSeconds }),
  });

  if (!res.ok) {
    throw new CostCalculatorPersistenceError('Could not generate secure download link.', {
      code: 'SIGNED_URL_FAILED',
      status: res.status,
    });
  }

  const data = await res.json().catch(() => ({}));
  const signedPath = data?.signedURL || data?.signedUrl;
  if (!signedPath) {
    throw new CostCalculatorPersistenceError('Signed URL response was empty.', {
      code: 'SIGNED_URL_EMPTY',
    });
  }
  return signedPath.startsWith('http') ? signedPath : `${baseUrl}/storage/v1${signedPath}`;
}

export async function deleteTravelDocument(
  session,
  docRecord,
  { runtimeConfig = config } = {}
) {
  const { baseUrl, anonKey, accessToken, userId } = assertStorageAuth(session, runtimeConfig);
  if (!docRecord?.id || !String(docRecord.storage_path || '').startsWith(`${userId}/`)) {
    throw new CostCalculatorPersistenceError('Cannot delete document outside your account.', {
      code: 'RLS_FORBIDDEN',
      status: 403,
    });
  }

  const encodedPath = docRecord.storage_path.split('/').map(encodeURIComponent).join('/');
  const storageRes = await fetch(`${baseUrl}/storage/v1/object/${DOCUMENT_BUCKET}/${encodedPath}`, {
    method: 'DELETE',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!storageRes.ok && storageRes.status !== 404) {
    throw new CostCalculatorPersistenceError('Could not delete file from private storage.', {
      code: 'STORAGE_DELETE_FAILED',
      status: storageRes.status,
    });
  }

  await supabaseRestRequest('travel_documents', {
    method: 'DELETE',
    query: { id: `eq.${docRecord.id}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

// ---------------------------------------------------------------------------
// Incident Activity History (Append-Only Audit Trail)
// ---------------------------------------------------------------------------

export async function listIncidentActivity(session, incidentId, { signal, runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('travel_incident_activity', {
    method: 'GET',
    query: {
      select: '*',
      incident_id: `eq.${incidentId}`,
      order: 'created_at.desc',
    },
    session,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function appendIncidentActivity(session, incidentId, { action, summary }, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('travel_incident_activity', {
    method: 'POST',
    body: {
      incident_id: incidentId,
      action: action || 'note_added',
      summary: String(summary || '').trim().slice(0, 500),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

// ---------------------------------------------------------------------------
// Personal Emergency Contacts (Private Owner-Scoped Sync)
// ---------------------------------------------------------------------------

export async function listPersonalContactsRemote(session, { signal, runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('user_emergency_contacts', {
    method: 'GET',
    query: { select: '*', order: 'is_primary.desc,name.asc' },
    session,
    signal,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createPersonalContactRemote(session, contact, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('user_emergency_contacts', {
    method: 'POST',
    body: {
      name: String(contact.name || '').trim(),
      relationship: String(contact.relationship || '').trim(),
      phone_number: String(contact.phone_number || '').trim(),
      notes: String(contact.notes || '').trim(),
      is_primary: Boolean(contact.is_primary),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updatePersonalContactRemote(session, contactId, patch, { runtimeConfig } = {}) {
  const body = {};
  if (patch.name !== undefined) body.name = String(patch.name).trim();
  if (patch.relationship !== undefined) body.relationship = String(patch.relationship).trim();
  if (patch.phone_number !== undefined) body.phone_number = String(patch.phone_number).trim();
  if (patch.notes !== undefined) body.notes = String(patch.notes).trim();
  if (patch.is_primary !== undefined) body.is_primary = Boolean(patch.is_primary);

  const rows = await supabaseRestRequest('user_emergency_contacts', {
    method: 'PATCH',
    query: { id: `eq.${contactId}` },
    body,
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deletePersonalContactRemote(session, contactId, { runtimeConfig } = {}) {
  await supabaseRestRequest('user_emergency_contacts', {
    method: 'DELETE',
    query: { id: `eq.${contactId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}
