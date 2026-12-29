import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  buildRecordNaturalKey,
  extractAuthToken,
  normalizeCpiPayload,
  normalizeCpiRecord,
  parseMonthNumber,
  validateSyncParams,
} from '../../../../../supabase/functions/sync-mospi-cpi/normalizer.ts';
import {
  fetchLatestOfficialSyncRun,
  fetchOfficialCpiIndices,
} from '../services/costCalculatorService';
import {
  CostCalculatorPersistenceError,
  SupabaseNotConfiguredError,
} from '../services/supabaseRest';
import { OfficialCpiCard } from '../components/OfficialCpiCard';

const TEST_CONFIG = {
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-public-key',
  isSupabaseConfigured: true,
};

const UNCONFIGURED = {
  supabaseUrl: '',
  supabaseAnonKey: '',
  isSupabaseConfigured: false,
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Feature 7 – MoSPI CPI Normalizer & Validator', () => {
  it('validates allowed query parameters and rejects malformed filters', () => {
    const valid = validateSyncParams({
      series: 'Current_series_2012',
      baseYear: '2012',
      year: '2024,2025',
      month: '1,6',
      stateCode: '1,2',
      sector: '3',
      groupCode: '5',
    });
    expect(valid.ok).toBe(true);
    expect(valid.params.Format).toBe('JSON');
    expect(valid.params.Base_year).toBe('2012');

    const bad = validateSyncParams({
      baseYear: '12',
      year: '1990',
      month: '13',
      stateCode: 'abc',
    });
    expect(bad.ok).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('extracts MoSPI Bearer token from Token, token, access_token, or nested data', () => {
    expect(extractAuthToken({ Token: 'abc-1' })).toBe('abc-1');
    expect(extractAuthToken({ token: 'abc-2' })).toBe('abc-2');
    expect(extractAuthToken({ access_token: 'abc-3' })).toBe('abc-3');
    expect(extractAuthToken({ data: { Token: 'nested-4' } })).toBe('nested-4');
    expect(extractAuthToken({ message: 'Login failed' })).toBeNull();
  });

  it('parses month numbers and names cleanly', () => {
    expect(parseMonthNumber(4)).toBe(4);
    expect(parseMonthNumber('09')).toBe(9);
    expect(parseMonthNumber('January')).toBe(1);
    expect(parseMonthNumber('Sep')).toBe(9);
    expect(parseMonthNumber('13')).toBeNull();
    expect(parseMonthNumber('')).toBeNull();
  });

  it('normalizes valid MoSPI CPI record and enforces base-year consistency', () => {
    const okRes = normalizeCpiRecord(
      {
        baseyear: '2012=100',
        year: '2025',
        month: 'February',
        state: 'All India',
        sector: 'Combined',
        group: 'Food and Beverages',
        subgroup: '',
        index: '191.4',
        inflation: '4.25',
        status: 'Provisional',
      },
      {
        series: 'Current_series_2012',
        expectedBaseYear: '2012',
        sourceUrl: 'https://esankhyiki.mospi.gov.in/',
        fetchedAt: '2026-12-29T00:00:00.000Z',
      }
    );

    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.row.base_year).toBe('2012');
      expect(okRes.row.year).toBe(2025);
      expect(okRes.row.month).toBe(2);
      expect(okRes.row.index_value).toBe(191.4);
      expect(okRes.row.inflation_pct).toBe(4.25);
      expect(okRes.row.source_name).toBe('MoSPI / NSO (e-Sankhyiki)');
    }

    const mismatch = normalizeCpiRecord(
      {
        baseyear: '2024',
        year: 2025,
        month: 2,
        state: 'All India',
        sector: 'Combined',
        index: 105,
      },
      {
        series: 'Current_series_2012',
        expectedBaseYear: '2012',
        sourceUrl: 'https://esankhyiki.mospi.gov.in/',
        fetchedAt: '2026-12-29T00:00:00.000Z',
      }
    );
    expect(mismatch.ok).toBe(false);
  });

  it('deduplicates repeated records, skips invalid rows, and rejects empty payloads', () => {
    const empty = normalizeCpiPayload(
      { data: [] },
      { series: 'Current_series_2012', sourceUrl: 'https://esankhyiki.mospi.gov.in/', fetchedAt: '2026-12-29T00:00:00.000Z' }
    );
    expect(empty.ok).toBe(false);
    expect(empty.error).toMatch(/empty/i);

    const invalidShape = normalizeCpiPayload(
      { unexpected: true },
      { series: 'Current_series_2012', sourceUrl: 'https://esankhyiki.mospi.gov.in/', fetchedAt: '2026-12-29T00:00:00.000Z' }
    );
    expect(invalidShape.ok).toBe(false);

    const mixed = normalizeCpiPayload(
      {
        data: [
          {
            baseyear: '2012',
            year: 2025,
            month: 1,
            state: 'All India',
            sector: 'Combined',
            group: 'GENERAL',
            index: 190.1,
            inflation: 4.1,
          },
          {
            baseyear: '2012',
            year: 2025,
            month: 1,
            state: 'All India',
            sector: 'Combined',
            group: 'GENERAL',
            index: 190.5,
            inflation: 4.3,
          },
          {
            baseyear: '2012',
            year: 2025,
            month: 1,
            state: 'All India',
            sector: 'Combined',
            index: -12,
          },
        ],
      },
      { series: 'Current_series_2012', expectedBaseYear: '2012', sourceUrl: 'https://esankhyiki.mospi.gov.in/', fetchedAt: '2026-12-29T00:00:00.000Z' }
    );

    expect(mixed.ok).toBe(true);
    expect(mixed.recordsFetched).toBe(3);
    expect(mixed.rows).toHaveLength(1);
    expect(mixed.deduplicatedCount).toBe(1);
    expect(mixed.skippedCount).toBe(1);
    expect(mixed.rows[0].index_value).toBe(190.5);
    expect(buildRecordNaturalKey(mixed.rows[0])).toBe('Current_series_2012|2012|2025|1|ALL|Combined|GENERAL|');
  });
});

describe('Feature 7 – Official CPI Supabase Read Service', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('throws SupabaseNotConfiguredError when Supabase credentials are absent', async () => {
    await expect(fetchOfficialCpiIndices({ runtimeConfig: UNCONFIGURED })).rejects.toBeInstanceOf(
      SupabaseNotConfiguredError
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('fetches official CPI indices with filters and latest sync run using anon key', async () => {
    fetchSpy
      .mockResolvedValueOnce(
        jsonResponse([
          {
            id: 'cpi-1',
            base_year: '2012',
            year: 2025,
            month: 2,
            state_name: 'All India',
            sector: 'Combined',
            group_code: 'GENERAL',
            index_value: 191.4,
            inflation_pct: 4.25,
          },
        ])
      )
      .mockResolvedValueOnce(
        jsonResponse([
          {
            id: 'run-1',
            source_key: 'mospi_cpi',
            status: 'succeeded',
            started_at: '2026-12-29T00:00:00Z',
          },
        ])
      );

    const rows = await fetchOfficialCpiIndices({
      baseYear: '2012',
      stateName: 'All India',
      limit: 20,
      runtimeConfig: TEST_CONFIG,
    });
    const syncRun = await fetchLatestOfficialSyncRun('mospi_cpi', {
      runtimeConfig: TEST_CONFIG,
    });

    expect(rows).toHaveLength(1);
    expect(syncRun.status).toBe('succeeded');

    const [cpiUrl, cpiInit] = fetchSpy.mock.calls[0];
    expect(cpiUrl).toContain('/rest/v1/official_cpi_indices');
    expect(cpiUrl).toContain('base_year=eq.2012');
    expect(cpiUrl).toContain('state_name=eq.All+India');
    expect(cpiInit.headers.apikey).toBe('anon-public-key');
  });

  it('surfaces structured persistence error when database returns 500', async () => {
    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ code: 'XX000', message: 'relation official_cpi_indices does not exist' }, 500)
    );

    await expect(
      fetchOfficialCpiIndices({ runtimeConfig: TEST_CONFIG })
    ).rejects.toBeInstanceOf(CostCalculatorPersistenceError);
  });
});

describe('Feature 7 – OfficialCpiCard UI', () => {
  it('renders loading, unconfigured, empty, and error states clearly', () => {
    const { rerender } = render(<OfficialCpiCard isLoading />);
    expect(screen.getByText(/Loading official CPI reference data/i)).toBeInTheDocument();

    rerender(<OfficialCpiCard isSupabaseConfigured={false} />);
    expect(screen.getByText(/Supabase not configured for official CPI data/i)).toBeInTheDocument();

    rerender(<OfficialCpiCard records={[]} />);
    expect(screen.getByText(/No official CPI records synchronized yet/i)).toBeInTheDocument();

    const onRetry = vi.fn();
    rerender(<OfficialCpiCard error="Database unavailable" onRetry={onRetry} />);
    expect(screen.getByText(/Database unavailable/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('displays CPI values, MoSPI attribution link, disclaimer, and separates base years', () => {
    const records = [
      {
        id: '1',
        series: 'Current_series_2024',
        base_year: '2024',
        year: 2025,
        month: 2,
        state_code: 'ALL',
        state_name: 'All India',
        sector: 'Combined',
        group_code: 'GENERAL',
        subgroup_code: '',
        index_value: 103.5,
        inflation_pct: 3.5,
        source_name: 'MoSPI / NSO (e-Sankhyiki)',
        fetched_at: '2026-12-29T00:00:00Z',
      },
      {
        id: '2',
        series: 'Current_series_2012',
        base_year: '2012',
        year: 2024,
        month: 12,
        state_code: 'ALL',
        state_name: 'All India',
        sector: 'Combined',
        group_code: 'GENERAL',
        subgroup_code: '',
        index_value: 192.1,
        inflation_pct: 5.2,
        source_name: 'MoSPI / NSO (e-Sankhyiki)',
        fetched_at: '2026-12-29T00:00:00Z',
      },
    ];

    render(
      <OfficialCpiCard
        records={records}
        latestSync={{
          status: 'succeeded',
          started_at: '2026-12-29T00:00:00Z',
          finished_at: '2026-12-29T00:01:00Z',
        }}
      />
    );

    // Attribution & non-quotation disclaimer
    expect(screen.getByRole('link', { name: /MoSPI e-Sankhyiki/i })).toHaveAttribute(
      'href',
      'https://esankhyiki.mospi.gov.in/'
    );
    expect(screen.getByText(/Economic indicator only/i)).toBeInTheDocument();
    expect(screen.getByText(/Sync: succeeded/i)).toBeInTheDocument();

    // Default shows latest base year 2024 only (103.50), not 2012 (192.10)
    expect(screen.getAllByText('103.50').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('192.10')).not.toBeInTheDocument();

    // Switching base year shows 2012 only
    fireEvent.change(screen.getByLabelText(/CPI Base Year/i), { target: { value: '2012' } });
    expect(screen.getAllByText('192.10').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('103.50')).not.toBeInTheDocument();
  });
});
