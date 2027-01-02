import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../../contexts/AuthContext';
import { HelpDeskProvider } from '../context/HelpDeskContext';
import { HelpDeskDashboardPage } from '../pages/HelpDeskDashboardPage';
import { EmergencyContactsPage } from '../pages/EmergencyContactsPage';
import { IncidentReportPage } from '../pages/IncidentReportPage';
import { DocumentVaultPage } from '../pages/DocumentVaultPage';
import {
  buildUserDocumentPath,
  filterEmergencyContacts,
  formatFileSize,
  getEscalationGuidance,
  sanitizeStorageFileName,
  validateDocumentUpload,
  validateIncidentForm,
} from '../utils/helpDeskUtils';
import {
  BUNDLED_EMERGENCY_DIRECTORY,
  buildTelHref,
  filterDirectoryEntries,
  mergeEmergencyContacts,
} from '../utils/emergencyDirectory';
import {
  clearPersonalContacts,
  exportPersonalContactsJson,
  getPersonalContactsStorageKey,
  parseImportedContactsJson,
  readPersonalContacts,
  validatePersonalContact,
  writePersonalContacts,
} from '../utils/personalContacts';
import {
  buildShareableMapUrl,
  formatCoordinatesText,
  isLocationStale,
  mapGeolocationError,
} from '../utils/locationService';
import {
  createQueuedSupportCase,
  enqueueSupportCase,
  processSupportQueue,
} from '../utils/supportQueue';
import {
  createDocumentSignedUrl,
  createTravelIncident,
  deleteTravelDocument,
  uploadTravelDocument,
} from '../services/helpDeskService';
import {
  CostCalculatorPersistenceError,
  ValidationError,
} from '../../cost-calculator/services/supabaseRest';

const TEST_CONFIG = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-public-key',
  isSupabaseConfigured: true,
};

const TEST_SESSION = {
  accessToken: 'user-jwt-123',
  user: { id: 'user-uuid-42', email: 'traveler@example.com' },
};

describe('Feature 20 – Validation, Storage Paths & Escalation Helpers', () => {
  it('validates incident form required fields, dates, description length, and severity', () => {
    const invalid = validateIncidentForm({
      category: 'not_real',
      title: 'Hi',
      description: 'Short',
      country: 'I',
      incident_date: '2099-01-01',
      severity: 'extreme',
    });
    expect(invalid.category).toBeTruthy();
    expect(invalid.title).toBeTruthy();
    expect(invalid.description).toBeTruthy();
    expect(invalid.country).toBeTruthy();
    expect(invalid.incidentDate).toBeTruthy();
    expect(invalid.severity).toBeTruthy();

    const valid = validateIncidentForm({
      category: 'lost_passport',
      title: 'Lost passport near station',
      description: 'Misplaced passport pouch while boarding express train.',
      country: 'Japan',
      incident_date: '2026-12-01',
      severity: 'high',
    });
    expect(valid).toEqual({});
  });

  it('validates document MIME types, size limits, and sanitizes storage paths', () => {
    const badFile = { name: 'script.exe', type: 'application/x-msdownload', size: 500 };
    const tooBig = { name: 'big.pdf', type: 'application/pdf', size: 15 * 1024 * 1024 };
    const goodFile = { name: '../my passport (2026).pdf', type: 'application/pdf', size: 2048 };

    expect(validateDocumentUpload({ file: badFile, documentName: 'x', category: 'bad' })).toMatchObject({
      documentName: expect.any(String),
      category: expect.any(String),
      file: expect.any(String),
    });
    expect(validateDocumentUpload({ file: tooBig, documentName: 'Passport', category: 'passport' }).file).toMatch(/10 MB/i);
    expect(validateDocumentUpload({ file: goodFile, documentName: 'Passport Scan', category: 'passport' })).toEqual({});

    const safe = sanitizeStorageFileName(goodFile.name);
    expect(safe).not.toContain('..');
    expect(safe).not.toContain('/');
    expect(buildUserDocumentPath('user-uuid-42', goodFile.name)).toMatch(/^user-uuid-42\/\d+-[a-z0-9]+-/);
    expect(formatFileSize(2048)).toBe('2.0 KB');
  });

  it('returns rule-based escalation guidance with no-dispatch disclaimer and cross-module links', () => {
    const scam = getEscalationGuidance('tourist_scam', 'low');
    expect(scam.isUrgent).toBe(false);
    expect(scam.disclaimer).toMatch(/does not dispatch/i);
    expect(scam.links.some((l) => l.to === '/modules/fair-price-guide/scams')).toBe(true);

    const medical = getEscalationGuidance('medical_emergency', 'high');
    expect(medical.isUrgent).toBe(true);
    expect(medical.links.some((l) => l.to === '/modules/smart-phrasebook/emergency')).toBe(true);
    expect(medical.links.some((l) => l.to === '/modules/travel-help-desk/documents')).toBe(true);
  });

  it('filters emergency contacts by search term and category', () => {
    const sample = [
      { id: '1', country: 'India', city: 'National', category: 'police', contact_name: 'Police Desk', source_name: 'Official' },
      { id: '2', country: 'Japan', city: 'Tokyo', category: 'embassy_consular', contact_name: 'Consular Mission', source_name: 'MFA' },
    ];
    expect(filterEmergencyContacts(sample, { search: 'tokyo' })).toHaveLength(1);
    expect(filterEmergencyContacts(sample, { category: 'police' })).toHaveLength(1);
    expect(filterEmergencyContacts(sample, { search: 'japan', category: 'police' })).toHaveLength(0);
  });
});

describe('Feature 20 – Help Desk Service & Storage Ownership Guards', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('forces initial status = submitted when creating an incident and rejects invalid input early', async () => {
    await expect(
      createTravelIncident(TEST_SESSION, { title: 'x' }, { runtimeConfig: TEST_CONFIG })
    ).rejects.toBeInstanceOf(ValidationError);
    expect(fetchSpy).not.toHaveBeenCalled();

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify([{ id: 'inc-1', status: 'submitted' }]), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const created = await createTravelIncident(
      TEST_SESSION,
      {
        category: 'theft_robbery',
        title: 'Wallet stolen at market',
        description: 'My wallet was taken in a crowded street market.',
        country: 'Thailand',
        incident_date: '2026-12-01',
        severity: 'high',
        status: 'escalated', // attempted escalation must be ignored
      },
      { runtimeConfig: TEST_CONFIG }
    );

    expect(created.id).toBe('inc-1');
    const body = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(body.status).toBe('submitted');
  });

  it('blocks signed URL and delete requests outside the authenticated user path', async () => {
    await expect(
      createDocumentSignedUrl(TEST_SESSION, 'other-user/passport.pdf', { runtimeConfig: TEST_CONFIG })
    ).rejects.toBeInstanceOf(CostCalculatorPersistenceError);

    await expect(
      deleteTravelDocument(
        TEST_SESSION,
        { id: 'doc-9', storage_path: 'other-user/passport.pdf' },
        { runtimeConfig: TEST_CONFIG }
      )
    ).rejects.toBeInstanceOf(CostCalculatorPersistenceError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('cleans up uploaded storage object when metadata insert fails', async () => {
    fetchSpy
      // 1. Storage upload succeeds
      .mockResolvedValueOnce(new Response(JSON.stringify({ Key: 'user-uuid-42/file.pdf' }), { status: 200 }))
      // 2. DB metadata insert fails
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: '23503', message: 'Trip not found' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      // 3. Compensating storage delete
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    const file = new File(['hello'], 'visa.pdf', { type: 'application/pdf' });
    await expect(
      uploadTravelDocument(
        TEST_SESSION,
        { file, documentName: 'Tourist Visa', category: 'visa', tripId: 'missing-trip' },
        { runtimeConfig: TEST_CONFIG }
      )
    ).rejects.toBeInstanceOf(CostCalculatorPersistenceError);

    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(fetchSpy.mock.calls[2][1].method).toBe('DELETE');
  });
});

describe('Feature 20 – UI Pages', () => {
  function wrap(ui) {
    return render(
      <MemoryRouter>
        <AuthProvider>
          <HelpDeskProvider>{ui}</HelpDeskProvider>
        </AuthProvider>
      </MemoryRouter>
    );
  }

  it('renders Help Now / Emergency SOS Dashboard with instant 112 and all verified shortcuts', async () => {
    wrap(<HelpDeskDashboardPage />);
    expect(await screen.findByText(/Immediate Emergency Assistance/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /SOS — Call 112/i })).toHaveAttribute('href', 'tel:112');
    expect(screen.getByRole('link', { name: /Call 181/i })).toHaveAttribute('href', 'tel:181');
    expect(screen.getByRole('link', { name: /Call 1930/i })).toHaveAttribute('href', 'tel:1930');
    expect(screen.getByRole('link', { name: /Call 1363/i })).toHaveAttribute('href', 'tel:1363');
    expect(screen.getByRole('link', { name: /Call 139/i })).toHaveAttribute('href', 'tel:139');
    expect(screen.getByText(/System & Offline Diagnostics/i)).toBeInTheDocument();
  });

  it('shows bundled verified contacts, state caveat for 181, personal contact manager, and official portals', async () => {
    wrap(<EmergencyContactsPage />);
    expect(await screen.findByText(/National Emergency Response Support System/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Personal Emergency Contacts/i })).toBeInTheDocument();
    expect(screen.getAllByText(/except West Bengal/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Ministry of External Affairs/i)).toBeInTheDocument();
  });

  it('shows escalation guidance and offline queue action on Incident Report page', async () => {
    wrap(<IncidentReportPage />);
    expect(await screen.findByText(/Queue Locally \(Pending Sync\)/i)).toBeInTheDocument();
    expect(screen.getByText(/does not dispatch police/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Incident Category/i), { target: { value: 'tourist_scam' } });
    expect(await screen.findByRole('link', { name: /Open Fair Price Guide Scam Alerts/i })).toBeInTheDocument();
  });

  it('disables persistent uploads honestly when unconfigured on Document Vault page', async () => {
    wrap(<DocumentVaultPage />);
    expect(await screen.findByText(/Persistent secure storage unavailable/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Upload to Private Vault/i })).toBeDisabled();
  });
});

describe('Feature 20 – Help Now SOS: Directory, Personal Contacts, Location, Queue & Static Security', () => {
  afterEach(() => {
    clearPersonalContacts('user-a');
    clearPersonalContacts('user-b');
    clearPersonalContacts(null);
    vi.restoreAllMocks();
  });

  it('bundles all 5 verified Indian emergency numbers with official URLs and deduplicates merges', () => {
    const numbers = BUNDLED_EMERGENCY_DIRECTORY.map((e) => e.phone_number);
    expect(numbers).toEqual(['112', '181', '1930', '1363', '139']);
    for (const entry of BUNDLED_EMERGENCY_DIRECTORY) {
      expect(entry.source_url).toMatch(/^https:\/\//);
      expect(entry.last_verified_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry.is_bundled_offline).toBe(true);
    }

    const whl = BUNDLED_EMERGENCY_DIRECTORY.find((e) => e.phone_number === '181');
    expect(whl.scope).toBe('state_dependent');
    expect(whl.availability_notes).toMatch(/West Bengal/i);

    expect(buildTelHref('+91 1800-11-1363')).toBe('tel:+911800111363');
    expect(buildTelHref('invalid')).toBeNull();

    const merged = mergeEmergencyContacts([
      { id: 'dup', country: 'India', phone_number: '112', contact_name: 'Dup 112' },
      { id: 'jp-1', country: 'Japan', phone_number: '110', contact_name: 'Japan Police', category: 'police' },
    ]);
    expect(merged).toHaveLength(6);
    expect(filterDirectoryEntries(merged, { scope: 'state_dependent' })).toHaveLength(1);
    expect(filterDirectoryEntries(merged, { category: 'cybercrime' })).toHaveLength(1);
  });

  it('isolates personal emergency contacts per user and validates export/import safely', () => {
    expect(getPersonalContactsStorageKey('user-a')).not.toBe(getPersonalContactsStorageKey('user-b'));
    expect(getPersonalContactsStorageKey('user-a')).not.toBe(getPersonalContactsStorageKey(null));

    expect(validatePersonalContact({ name: 'A', phone_number: '12' })).toMatchObject({
      name: expect.any(String),
      phone_number: expect.any(String),
    });

    const aliceContacts = [
      {
        id: 'pc-1',
        name: 'Alice Mom',
        relationship: 'Family',
        phone_number: '+91 98765 00001',
        notes: 'Primary',
        is_primary: true,
        created_at: '2027-01-02T00:00:00Z',
        updated_at: '2027-01-02T00:00:00Z',
      },
    ];
    expect(writePersonalContacts(aliceContacts, 'user-a')).toBe(true);
    expect(readPersonalContacts('user-a')).toHaveLength(1);
    expect(readPersonalContacts('user-b')).toHaveLength(0);
    expect(readPersonalContacts(null)).toHaveLength(0);

    const exported = exportPersonalContactsJson(aliceContacts);
    const imported = parseImportedContactsJson(exported);
    expect(imported.error).toBeNull();
    expect(imported.contacts).toHaveLength(1);
    expect(imported.contacts[0].name).toBe('Alice Mom');

    const badImport = parseImportedContactsJson('{not json');
    expect(badImport.error).toMatch(/Invalid JSON/i);
  });

  it('formats location coordinates, shareable links, errors, and staleness correctly', () => {
    const coords = {
      latitude: 18.52043,
      longitude: 73.856744,
      accuracyMeters: 24.6,
      capturedAt: new Date().toISOString(),
    };
    expect(formatCoordinatesText(coords)).toBe('18.520430, 73.856744 (±25m)');
    expect(buildShareableMapUrl(coords)).toContain('openstreetmap.org');
    expect(isLocationStale(coords)).toBe(false);
    expect(isLocationStale({ ...coords, capturedAt: '2020-01-01T00:00:00Z' })).toBe(true);

    expect(mapGeolocationError({ code: 1 }).status).toBe('denied');
    expect(mapGeolocationError({ code: 3 }).status).toBe('timeout');
    expect(mapGeolocationError({ code: 2 }).status).toBe('unavailable');
  });

  it('queues offline cases with idempotency, retries failures, and halts on 401/403 auth errors', async () => {
    const item = createQueuedSupportCase(
      {
        category: 'lost_belongings',
        title: 'Left backpack at station',
        description: 'Forgot blue daypack near platform 2 waiting bench.',
        country: 'India',
        incident_date: '2027-01-01',
        severity: 'medium',
      },
      'user-1',
      'idem-key-123456'
    );
    const q1 = enqueueSupportCase([], item);
    const q2 = enqueueSupportCase(q1, item);
    expect(q2).toHaveLength(1); // duplicate prevented

    const okResult = await processSupportQueue(q2, {
      submit: async () => ({ id: 'srv-101' }),
    });
    expect(okResult.syncedCount).toBe(1);
    expect(okResult.items[0].sync_status).toBe('synced');
    expect(okResult.items[0].server_id).toBe('srv-101');

    const authFail = await processSupportQueue(q2, {
      submit: async () => {
        const err = new Error('Unauthorized');
        err.status = 401;
        throw err;
      },
    });
    expect(authFail.failedCount).toBe(1);
    expect(authFail.items[0].sync_status).toBe('failed');
    expect(authFail.authError).toMatch(/session expired/i);
  });

  it('static SQL & Service Worker security verification (migration 202701020001 + sw.js)', () => {
    const migrationSql = readFileSync(
      resolve(process.cwd(), '../supabase/migrations/202701020001_help_desk_sos_upgrade.sql'),
      'utf8'
    );
    expect(migrationSql).toContain('client_request_id');
    expect(migrationSql).toContain('idx_travel_incidents_user_client_req');
    expect(migrationSql).toContain('travel_incident_activity');
    expect(migrationSql).toContain('user_emergency_contacts');
    expect(migrationSql).toContain('enforce_user_emergency_contact_owner');
    expect(migrationSql).toContain('REVOKE ALL ON FUNCTION public.enforce_user_emergency_contact_owner() FROM PUBLIC, anon, authenticated;');
    expect(migrationSql).toContain('GRANT SELECT, INSERT ON public.travel_incident_activity TO authenticated;');
    expect(migrationSql).toContain("'112'");
    expect(migrationSql).toContain("'181'");
    expect(migrationSql).toContain("'1930'");
    expect(migrationSql).toContain("'1363'");
    expect(migrationSql).toContain("'139'");

    const swSource = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(swSource).toContain('safargo-helpnow-v2');
    expect(swSource).toContain('/modules/travel-help-desk');
    expect(swSource).toContain("path.startsWith('/rest/v1/travel_incidents')");
    expect(swSource).toContain("path.startsWith('/rest/v1/travel_documents')");
    expect(swSource).toContain("path.startsWith('/storage/v1/')");
    expect(swSource).toContain('tel:112');
  });
});
