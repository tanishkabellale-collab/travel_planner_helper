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

  it('renders Help Desk Dashboard with metrics and empty states', async () => {
    wrap(<HelpDeskDashboardPage />);
    expect(await screen.findByText(/Travel Help Desk & Emergency Assistance/i)).toBeInTheDocument();
    expect(screen.getByText(/No incidents logged/i)).toBeInTheDocument();
    expect(screen.getByText(/No trips linked yet/i)).toBeInTheDocument();
  });

  it('shows honest empty database state and official government portals on Emergency Contacts page', async () => {
    wrap(<EmergencyContactsPage />);
    expect(await screen.findByText(/No verified database contacts available yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Ministry of External Affairs/i)).toBeInTheDocument();
  });

  it('shows escalation guidance and sign-in safeguard on Incident Report page', async () => {
    wrap(<IncidentReportPage />);
    expect(await screen.findByText(/Sign in required to save incident logs/i)).toBeInTheDocument();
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
