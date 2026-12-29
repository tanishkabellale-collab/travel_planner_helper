/**
 * Pure validation, parsing, and normalization helpers for the MoSPI e-Sankhyiki CPI API.
 * Shared between the Supabase Edge Function (Deno) and Vitest unit tests.
 *
 * Documented API endpoints:
 *   - POST https://api.mospi.gov.in/api/login
 *   - GET  https://api.mospi.gov.in/api/cpi/getCPIIndex
 */

export const MOSPI_DEFAULT_BASE_URL = 'https://api.mospi.gov.in';
export const MOSPI_LOGIN_PATH = '/api/login';
export const MOSPI_DEFAULT_CPI_PATH = '/api/cpi/getCPIIndex';
export const MOSPI_SOURCE_KEY = 'mospi_cpi';
export const MOSPI_SOURCE_NAME = 'MoSPI / NSO (e-Sankhyiki)';
export const MOSPI_PORTAL_URL = 'https://esankhyiki.mospi.gov.in/';

export const CPI_CONFLICT_COLUMNS = [
  'series',
  'base_year',
  'year',
  'month',
  'state_code',
  'sector',
  'group_code',
  'subgroup_code',
].join(',');

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

export interface SyncQueryParams {
  series?: string;
  baseYear?: string;
  year?: string;
  month?: string;
  stateCode?: string;
  groupCode?: string;
  subgroupCode?: string;
  sector?: string;
}

export interface NormalizedCpiRow {
  series: string;
  base_year: string;
  year: number;
  month: number;
  state_code: string;
  state_name: string;
  sector: string;
  group_code: string;
  subgroup_code: string;
  index_value: number;
  inflation_pct: number | null;
  source_status: string | null;
  source_name: string;
  source_url: string;
  fetched_at: string;
}

export function normalizeBaseYear(raw: unknown): string | null {
  const str = String(raw ?? '').trim();
  if (!str) return null;
  const match = str.match(/^(\d{4})(?:=100)?$/);
  if (!match) return null;
  return match[1];
}

export function parseMonthNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (Number.isInteger(num) && num >= 1 && num <= 12) {
    return num;
  }
  const key = String(raw).trim().toLowerCase();
  return MONTH_NAME_MAP[key] ?? null;
}

export function parseFiniteNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || typeof raw === 'boolean') return null;
  const str = String(raw).trim();
  if (!str || str === '-' || str.toUpperCase() === 'NA' || str.toUpperCase() === 'N/A') {
    return null;
  }
  const num = Number(str.replace(/,/g, ''));
  return Number.isFinite(num) ? num : null;
}

function validateCsvIntList(value: string, min: number, max: number, label: string): string | null {
  const parts = value
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return `${label} must contain at least one valid integer.`;
  for (const part of parts) {
    const n = Number(part);
    if (!Number.isInteger(n) || n < min || n > max) {
      return `${label} contains invalid value "${part}" (expected ${min}-${max}).`;
    }
  }
  return null;
}

export function validateSyncParams(input: SyncQueryParams = {}): {
  ok: boolean;
  params: Record<string, string>;
  series: string;
  baseYear: string | null;
  errors: string[];
} {
  const errors: string[] = [];
  const params: Record<string, string> = { Format: 'JSON' };

  const series = String(input.series || 'Current_series_2012').trim();
  if (!/^[A-Za-z0-9_.-]{2,64}$/.test(series)) {
    errors.push('Invalid series format.');
  } else {
    params.Series = series;
  }

  let baseYear: string | null = null;
  if (input.baseYear !== undefined && input.baseYear !== '') {
    baseYear = normalizeBaseYear(input.baseYear);
    if (!baseYear) {
      errors.push('baseYear must be a 4-digit year (e.g., 2012 or 2024).');
    } else {
      params.Base_year = baseYear;
    }
  }

  if (input.year) {
    const err = validateCsvIntList(String(input.year), 2000, 2100, 'year');
    if (err) errors.push(err);
    else params.Year = String(input.year).trim();
  }

  if (input.month) {
    const err = validateCsvIntList(String(input.month), 1, 12, 'month');
    if (err) errors.push(err);
    else params.Month = String(input.month).trim();
  }

  if (input.stateCode) {
    const err = validateCsvIntList(String(input.stateCode), 0, 99, 'stateCode');
    if (err) errors.push(err);
    else params.State_code = String(input.stateCode).trim();
  }

  if (input.groupCode) {
    const err = validateCsvIntList(String(input.groupCode), 0, 99, 'groupCode');
    if (err) errors.push(err);
    else params.Group_code = String(input.groupCode).trim();
  }

  if (input.sector) {
    const err = validateCsvIntList(String(input.sector), 1, 9, 'sector');
    if (err) errors.push(err);
    else params.Sector = String(input.sector).trim();
  }

  if (input.subgroupCode) {
    const val = String(input.subgroupCode).trim();
    if (!/^[0-9.,\s]+$/.test(val)) {
      errors.push('subgroupCode must contain numeric/dotted codes separated by commas.');
    } else {
      params.Subgroup_code = val;
    }
  }

  return {
    ok: errors.length === 0,
    params,
    series,
    baseYear,
    errors,
  };
}

export function extractAuthToken(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as Record<string, unknown>;
  const direct = obj.Token ?? obj.token ?? obj.access_token;
  if (typeof direct === 'string' && direct.trim().length > 0) {
    return direct.trim();
  }
  const nested = obj.data;
  if (nested && typeof nested === 'object') {
    const nestedObj = nested as Record<string, unknown>;
    const inner = nestedObj.Token ?? nestedObj.token ?? nestedObj.access_token;
    if (typeof inner === 'string' && inner.trim().length > 0) {
      return inner.trim();
    }
  }
  return null;
}

export function buildRecordNaturalKey(row: Pick<
  NormalizedCpiRow,
  'series' | 'base_year' | 'year' | 'month' | 'state_code' | 'sector' | 'group_code' | 'subgroup_code'
>): string {
  return [
    row.series,
    row.base_year,
    row.year,
    row.month,
    row.state_code,
    row.sector,
    row.group_code,
    row.subgroup_code,
  ].join('|');
}

function cleanCode(value: unknown, fallback = ''): string {
  const s = String(value ?? '').trim();
  return s ? s.slice(0, 64) : fallback;
}

export function normalizeCpiRecord(
  raw: unknown,
  ctx: {
    series: string;
    expectedBaseYear?: string | null;
    sourceUrl: string;
    fetchedAt: string;
  }
): { ok: true; row: NormalizedCpiRow } | { ok: false; reason: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, reason: 'Record is not a JSON object.' };
  }

  const r = raw as Record<string, unknown>;

  const baseYear = normalizeBaseYear(r.baseyear ?? r.base_year ?? r.Base_year ?? ctx.expectedBaseYear);
  if (!baseYear) {
    return { ok: false, reason: 'Missing or invalid baseyear.' };
  }
  if (ctx.expectedBaseYear && baseYear !== ctx.expectedBaseYear) {
    return {
      ok: false,
      reason: `Base year mismatch: expected ${ctx.expectedBaseYear}, got ${baseYear}.`,
    };
  }

  const year = parseFiniteNumber(r.year ?? r.Year);
  if (year === null || !Number.isInteger(year) || year < 2000 || year > 2100) {
    return { ok: false, reason: 'Missing or invalid year.' };
  }

  const month = parseMonthNumber(r.month ?? r.Month);
  if (month === null) {
    return { ok: false, reason: 'Missing or invalid month.' };
  }

  const stateName = String(r.state ?? r.state_name ?? r.State ?? 'All India').trim();
  if (stateName.length < 2) {
    return { ok: false, reason: 'Missing or invalid state name.' };
  }

  const sector = String(r.sector ?? r.Sector ?? 'Combined').trim();
  if (sector.length < 2) {
    return { ok: false, reason: 'Missing or invalid sector.' };
  }

  const indexValue = parseFiniteNumber(r.index ?? r.index_value ?? r.Index);
  if (indexValue === null || indexValue <= 0) {
    return { ok: false, reason: 'Missing or non-positive CPI index value.' };
  }

  const inflationPct = parseFiniteNumber(r.inflation ?? r.inflation_pct ?? r.Inflation);
  const stateCode = cleanCode(r.state_code ?? r.State_code, stateName.toUpperCase() === 'ALL INDIA' ? 'ALL' : stateName.toUpperCase());
  const groupCode = cleanCode(r.group_code ?? r.group ?? r.Group, 'GENERAL');
  const subgroupCode = cleanCode(r.subgroup_code ?? r.subgroup ?? r.Subgroup, '');
  const sourceStatusRaw = r.status ?? r.Status;
  const sourceStatus =
    sourceStatusRaw !== undefined && sourceStatusRaw !== null && String(sourceStatusRaw).trim()
      ? String(sourceStatusRaw).trim().slice(0, 80)
      : null;

  return {
    ok: true,
    row: {
      series: ctx.series,
      base_year: baseYear,
      year,
      month,
      state_code: stateCode,
      state_name: stateName,
      sector,
      group_code: groupCode,
      subgroup_code: subgroupCode,
      index_value: Math.round(indexValue * 10_000) / 10_000,
      inflation_pct: inflationPct === null ? null : Math.round(inflationPct * 10_000) / 10_000,
      source_status: sourceStatus,
      source_name: MOSPI_SOURCE_NAME,
      source_url: ctx.sourceUrl || MOSPI_PORTAL_URL,
      fetched_at: ctx.fetchedAt,
    },
  };
}

export function extractRawRecords(payload: unknown): unknown[] | null {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data;
    if (Array.isArray(obj.records)) return obj.records;
    if (Array.isArray(obj.result)) return obj.result;
  }
  return null;
}

export function normalizeCpiPayload(
  payload: unknown,
  ctx: {
    series: string;
    expectedBaseYear?: string | null;
    sourceUrl: string;
    fetchedAt: string;
  }
): {
  ok: boolean;
  rows: NormalizedCpiRow[];
  recordsFetched: number;
  skippedCount: number;
  deduplicatedCount: number;
  rejectionSamples: string[];
  error?: string;
} {
  const rawList = extractRawRecords(payload);
  if (!rawList) {
    return {
      ok: false,
      rows: [],
      recordsFetched: 0,
      skippedCount: 0,
      deduplicatedCount: 0,
      rejectionSamples: [],
      error: 'Unexpected MoSPI CPI response format: expected an array or object containing data[].',
    };
  }

  if (rawList.length === 0) {
    return {
      ok: false,
      rows: [],
      recordsFetched: 0,
      skippedCount: 0,
      deduplicatedCount: 0,
      rejectionSamples: [],
      error: 'MoSPI CPI API returned an empty dataset; existing records were preserved.',
    };
  }

  const byKey = new Map<string, NormalizedCpiRow>();
  const rejectionSamples: string[] = [];
  let skippedCount = 0;
  let deduplicatedCount = 0;

  for (let i = 0; i < rawList.length; i += 1) {
    const res = normalizeCpiRecord(rawList[i], ctx);
    if (!res.ok) {
      skippedCount += 1;
      if (rejectionSamples.length < 5) {
        rejectionSamples.push(`Row ${i}: ${res.reason}`);
      }
      continue;
    }

    const key = buildRecordNaturalKey(res.row);
    if (byKey.has(key)) {
      deduplicatedCount += 1;
    }
    byKey.set(key, res.row);
  }

  const rows = Array.from(byKey.values());
  if (rows.length === 0) {
    return {
      ok: false,
      rows: [],
      recordsFetched: rawList.length,
      skippedCount,
      deduplicatedCount,
      rejectionSamples,
      error: 'No valid CPI records remained after validation; existing records were preserved.',
    };
  }

  return {
    ok: true,
    rows,
    recordsFetched: rawList.length,
    skippedCount,
    deduplicatedCount,
    rejectionSamples,
  };
}
