/**
 * Feature 10 persistence service.
 * Reuses Feature 7's `supabaseRestRequest`, `ValidationError`, `listSavedTrips`,
 * `getTripBundle`, `createTrip`, `updateTrip`, `deleteTrip`, traveller CRUD,
 * and `fetchCurrencyRates` directly — zero duplicate trip/budget tables or REST clients.
 */
import {
  addTripTraveller,
  createTrip,
  deleteTrip,
  deleteTripTraveller,
  fetchCurrencyRates,
  getTripBundle,
  listSavedTrips,
  updateTrip,
} from '../../cost-calculator/services/costCalculatorService';
import {
  ValidationError,
  supabaseRestRequest,
} from '../../cost-calculator/services/supabaseRest';
import { config } from '../../../services/config';
import {
  buildTripFingerprint,
  validateItineraryDay,
  validateItineraryItem,
} from '../utils/planner';

export {
  addTripTraveller,
  createTrip,
  deleteTrip,
  deleteTripTraveller,
  fetchCurrencyRates,
  getTripBundle,
  listSavedTrips,
  updateTrip,
};

const inFlightCreates = new Map();

/**
 * Wraps Feature 7's `createTrip` with duplicate-submission protection during retries.
 */
export async function createTripIdempotent(session, tripInput, options = {}) {
  const fingerprint = buildTripFingerprint(tripInput);
  if (inFlightCreates.has(fingerprint)) {
    return inFlightCreates.get(fingerprint);
  }

  const promise = createTrip(session, {
    trip: tripInput,
    travellers: options.travellers || [],
    budgetSettings: options.budgetSettings || null,
    runtimeConfig: options.runtimeConfig,
  }).finally(() => {
    inFlightCreates.delete(fingerprint);
  });

  inFlightCreates.set(fingerprint, promise);
  return promise;
}

export async function listItineraryDays(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_itinerary_days', {
    method: 'GET',
    query: {
      select: '*',
      trip_id: `eq.${tripId}`,
      order: 'day_number.asc',
    },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createItineraryDay(session, tripId, day, { runtimeConfig } = {}) {
  const errors = validateItineraryDay(day);
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(Object.values(errors)[0], errors);
  }
  const rows = await supabaseRestRequest('trip_itinerary_days', {
    method: 'POST',
    body: {
      trip_id: tripId,
      user_id: session?.user?.id,
      day_number: Number(day.dayNumber ?? day.day_number),
      date: day.date || null,
      title: String(day.title || '').trim(),
      notes: String(day.notes || '').trim(),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deleteItineraryDay(session, dayId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_itinerary_days', {
    method: 'DELETE',
    query: { id: `eq.${dayId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

export async function listItineraryItems(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_itinerary_items', {
    method: 'GET',
    query: {
      select: '*',
      trip_id: `eq.${tripId}`,
      order: 'sort_order.asc,start_time.asc.nullslast',
    },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createItineraryItem(session, { dayId, tripId }, item, { runtimeConfig } = {}) {
  const errors = validateItineraryItem(item);
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(Object.values(errors)[0], errors);
  }

  const rows = await supabaseRestRequest('trip_itinerary_items', {
    method: 'POST',
    body: {
      itinerary_day_id: dayId,
      trip_id: tripId,
      user_id: session?.user?.id,
      title: String(item.title).trim(),
      description: String(item.description || '').trim(),
      location: String(item.location || '').trim(),
      start_time: item.startTime || item.start_time || null,
      end_time: item.endTime || item.end_time || null,
      estimated_cost: Number(item.estimatedCost ?? item.estimated_cost ?? 0) || 0,
      category: item.category || 'sightseeing',
      status: item.status || 'planned',
      notes: String(item.notes || '').trim(),
      sort_order: Number(item.sortOrder ?? item.sort_order ?? 0) || 0,
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updateItineraryItem(session, itemId, patch, { runtimeConfig } = {}) {
  if (patch.title !== undefined || patch.start_time !== undefined || patch.end_time !== undefined) {
    const errors = validateItineraryItem({
      title: patch.title ?? 'Valid placeholder',
      start_time: patch.start_time ?? patch.startTime,
      end_time: patch.end_time ?? patch.endTime,
      estimated_cost: patch.estimated_cost ?? patch.estimatedCost ?? 0,
    });
    if (Object.keys(errors).length > 0) {
      throw new ValidationError(Object.values(errors)[0], errors);
    }
  }

  const body = {};
  const allowed = [
    'itinerary_day_id',
    'title',
    'description',
    'location',
    'start_time',
    'end_time',
    'estimated_cost',
    'category',
    'status',
    'notes',
    'sort_order',
  ];
  for (const key of allowed) {
    if (patch[key] !== undefined) {
      body[key] = patch[key];
    }
  }

  const rows = await supabaseRestRequest('trip_itinerary_items', {
    method: 'PATCH',
    query: { id: `eq.${itemId}` },
    body,
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deleteItineraryItem(session, itemId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_itinerary_items', {
    method: 'DELETE',
    query: { id: `eq.${itemId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

// ---------------------------------------------------------------------------
// Extended Feature #10 Persistence (Bookings, Checklist, Contingency, Collab)
// Requires migration 202612310001_trip_planner_collaboration_persistence.sql.
// ---------------------------------------------------------------------------

export async function listTripBookings(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_bookings', {
    method: 'GET',
    query: { select: '*', trip_id: `eq.${tripId}`, order: 'travel_date.asc.nullslast' },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createTripBooking(session, tripId, booking, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_bookings', {
    method: 'POST',
    body: {
      trip_id: tripId,
      user_id: session?.user?.id,
      category: booking.category || 'other',
      provider: String(booking.provider || '').trim(),
      confirmation_number: String(booking.confirmation_number || '').trim(),
      booking_date: booking.booking_date || null,
      travel_date: booking.travel_date || null,
      amount: Number(booking.amount || 0),
      currency: String(booking.currency || 'INR').toUpperCase(),
      payment_status: booking.payment_status || 'pending',
      booking_status: booking.booking_status || 'planned',
      cancellation_deadline: booking.cancellation_deadline || null,
      booking_url: booking.booking_url || null,
      notes: String(booking.notes || '').trim(),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deleteTripBooking(session, bookingId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_bookings', {
    method: 'DELETE',
    query: { id: `eq.${bookingId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

export async function listChecklistItems(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_checklist_items', {
    method: 'GET',
    query: { select: '*', trip_id: `eq.${tripId}`, order: 'created_at.asc' },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createChecklistItem(session, tripId, item, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_checklist_items', {
    method: 'POST',
    body: {
      trip_id: tripId,
      user_id: session?.user?.id,
      title: String(item.title || '').trim(),
      category: item.category || 'preparation',
      completed: Boolean(item.completed),
      due_date: item.due_date || null,
      notes: String(item.notes || '').trim(),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function toggleChecklistItemRemote(session, itemId, completed, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_checklist_items', {
    method: 'PATCH',
    query: { id: `eq.${itemId}` },
    body: { completed: Boolean(completed) },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deleteChecklistItemRemote(session, itemId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_checklist_items', {
    method: 'DELETE',
    query: { id: `eq.${itemId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

export async function getTripContingency(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_contingency', {
    method: 'GET',
    query: { select: '*', trip_id: `eq.${tripId}` },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export async function upsertTripContingency(session, tripId, contingency, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_contingency', {
    method: 'POST',
    query: { on_conflict: 'trip_id' },
    body: {
      trip_id: tripId,
      user_id: session?.user?.id,
      backup_accommodation: String(contingency.backup_accommodation || '').trim(),
      alternative_transport: String(contingency.alternative_transport || '').trim(),
      emergency_budget: Number(contingency.emergency_budget || 0),
      backup_activities: String(contingency.backup_activities || '').trim(),
      emergency_contacts_note: String(contingency.emergency_contacts_note || '').trim(),
      local_instructions: String(contingency.local_instructions || '').trim(),
    },
    session,
    prefer: ['resolution=merge-duplicates', 'return=representation'],
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function sha256Hex(raw) {
  const value = String(raw || '').trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('Secure SHA-256 hashing (Web Crypto) is unavailable in this environment.');
}

export async function listTripMemberships(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_memberships', {
    method: 'GET',
    query: { select: '*', trip_id: `eq.${tripId}`, order: 'created_at.asc' },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function listTripInvitations(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_invitations', {
    method: 'GET',
    query: {
      select: 'id,trip_id,invited_by,email,role,status,expires_at,accepted_by,accepted_at,created_at,updated_at',
      trip_id: `eq.${tripId}`,
      order: 'created_at.desc',
    },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

/**
 * Creates a hashed-token invitation row in public.trip_invitations.
 * Plaintext token is NEVER stored in the database; caller receives it once if needed.
 */
export async function createTripInvitation(session, tripId, invitation, { runtimeConfig } = {}) {
  const email = String(invitation.email || '').trim().toLowerCase();
  const role = invitation.role === 'viewer' ? 'viewer' : 'editor';
  const rawToken = invitation.rawToken
    ? String(invitation.rawToken).trim()
    : (typeof crypto !== 'undefined' && crypto.randomUUID
      ? `${crypto.randomUUID()}-${crypto.randomUUID()}`
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = invitation.expires_at || new Date(Date.now() + 7 * 86_400_000).toISOString();

  const rows = await supabaseRestRequest('trip_invitations', {
    method: 'POST',
    body: {
      trip_id: tripId,
      invited_by: session?.user?.id,
      email,
      role,
      token_hash: tokenHash,
      status: 'pending',
      expires_at: expiresAt,
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  const created = Array.isArray(rows) ? rows[0] : rows;
  return created;
}

export async function revokeTripInvitationRemote(session, invitationId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_invitations', {
    method: 'PATCH',
    query: { id: `eq.${invitationId}` },
    body: { status: 'revoked' },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function listSharedNotes(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_shared_notes', {
    method: 'GET',
    query: { select: '*', trip_id: `eq.${tripId}`, order: 'created_at.desc' },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createSharedNote(session, tripId, content, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_shared_notes', {
    method: 'POST',
    body: {
      trip_id: tripId,
      author_id: session?.user?.id,
      content: String(content || '').trim(),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function listActivityHistory(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_activity_history', {
    method: 'GET',
    query: { select: '*', trip_id: `eq.${tripId}`, order: 'created_at.desc', limit: '50' },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function appendActivityHistory(session, tripId, entry, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_activity_history', {
    method: 'POST',
    body: {
      trip_id: tripId,
      actor_id: session?.user?.id,
      entity_type: String(entry.entity_type || 'trip'),
      entity_id: entry.entity_id ? String(entry.entity_id) : null,
      action: entry.action || 'updated',
      summary: String(entry.summary || '').trim().slice(0, 500),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function acceptTripInvitationRpc(session, token, { runtimeConfig } = {}) {
  const supabaseUrl = runtimeConfig?.supabaseUrl || config.supabaseUrl;
  const anonKey = runtimeConfig?.supabaseAnonKey || config.supabaseAnonKey;
  if (!supabaseUrl || !anonKey) {
    throw new Error('Supabase is not configured.');
  }
  const res = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/accept_trip_invitation`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${session?.accessToken || ''}`,
    },
    body: JSON.stringify({ p_token: String(token || '').trim() }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.message || payload?.error_description || 'Could not accept invitation.');
  }
  return payload;
}
