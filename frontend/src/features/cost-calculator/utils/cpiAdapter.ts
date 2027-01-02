/**
 * Official MoSPI CPI Adapter & Inflation-Adjusted Trip Cost Utilities.
 *
 * Strictly forbids fabricating official CPI statistics or mixing incompatible
 * CPI base years (e.g., 2012=100 vs 2024=100).
 */

export interface OfficialCpiRecord {
  id?: string;
  series?: string;
  base_year: string;
  year: number;
  month: number;
  state_code?: string;
  state_name: string;
  sector?: string;
  group_code?: string;
  subgroup_code?: string;
  index_value: number;
  inflation_pct?: number | null;
  source_name?: string;
  source_url?: string;
  fetched_at?: string;
}

export interface CpiAdjustmentResult {
  ok: boolean;
  reason?: string;
  originalAmount: number;
  adjustedAmount: number;
  deltaAmount: number;
  changePct: number;
  baseYear: string;
  fromPeriod: string;
  toPeriod: string;
  fromIndex: number;
  toIndex: number;
  sourceName: string;
  sourceUrl: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatCpiPeriod(year: number, month: number): string {
  const m = Number(month);
  const label = Number.isInteger(m) && m >= 1 && m <= 12 ? MONTHS[m - 1] : String(month);
  return `${label} ${year}`;
}

/**
 * Sorts CPI records chronologically (oldest -> newest) for a single base_year & state_name.
 */
export function filterComparableCpiSeries(
  records: ReadonlyArray<OfficialCpiRecord>,
  { baseYear, stateName }: { baseYear?: string; stateName?: string } = {}
): OfficialCpiRecord[] {
  const valid = records.filter(
    (r) =>
      r &&
      r.base_year &&
      Number.isFinite(Number(r.year)) &&
      Number.isFinite(Number(r.month)) &&
      Number.isFinite(Number(r.index_value)) &&
      Number(r.index_value) > 0
  );
  if (valid.length === 0) return [];

  const targetBaseYear = baseYear || valid[0].base_year;
  const targetState =
    stateName ||
    (valid.some((r) => r.state_name === 'All India') ? 'All India' : valid[0].state_name);

  return valid
    .filter((r) => String(r.base_year) === String(targetBaseYear) && r.state_name === targetState)
    .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month));
}

/**
 * Adjusts a nominal trip cost using two official CPI index values from the SAME base year.
 * Formula: adjusted = amount * (toIndex / fromIndex).
 */
export function computeInflationAdjustedCost({
  amount,
  fromRecord,
  toRecord,
}: {
  amount: number;
  fromRecord: OfficialCpiRecord | null | undefined;
  toRecord: OfficialCpiRecord | null | undefined;
}): CpiAdjustmentResult {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 0) {
    return {
      ok: false,
      reason: 'Enter a valid non-negative amount to adjust.',
      originalAmount: 0,
      adjustedAmount: 0,
      deltaAmount: 0,
      changePct: 0,
      baseYear: '',
      fromPeriod: '',
      toPeriod: '',
      fromIndex: 0,
      toIndex: 0,
      sourceName: '',
      sourceUrl: '',
    };
  }

  if (!fromRecord || !toRecord) {
    return {
      ok: false,
      reason: 'At least two official MoSPI CPI records from the same base year are required.',
      originalAmount: numericAmount,
      adjustedAmount: numericAmount,
      deltaAmount: 0,
      changePct: 0,
      baseYear: '',
      fromPeriod: '',
      toPeriod: '',
      fromIndex: 0,
      toIndex: 0,
      sourceName: '',
      sourceUrl: '',
    };
  }

  if (String(fromRecord.base_year) !== String(toRecord.base_year)) {
    return {
      ok: false,
      reason: `Cannot compare incompatible CPI base years (${fromRecord.base_year} vs ${toRecord.base_year}).`,
      originalAmount: numericAmount,
      adjustedAmount: numericAmount,
      deltaAmount: 0,
      changePct: 0,
      baseYear: '',
      fromPeriod: '',
      toPeriod: '',
      fromIndex: 0,
      toIndex: 0,
      sourceName: '',
      sourceUrl: '',
    };
  }

  const fromIndex = Number(fromRecord.index_value);
  const toIndex = Number(toRecord.index_value);
  if (!Number.isFinite(fromIndex) || fromIndex <= 0 || !Number.isFinite(toIndex) || toIndex <= 0) {
    return {
      ok: false,
      reason: 'CPI index values must be positive numbers.',
      originalAmount: numericAmount,
      adjustedAmount: numericAmount,
      deltaAmount: 0,
      changePct: 0,
      baseYear: String(fromRecord.base_year),
      fromPeriod: '',
      toPeriod: '',
      fromIndex: 0,
      toIndex: 0,
      sourceName: '',
      sourceUrl: '',
    };
  }

  const ratio = toIndex / fromIndex;
  const adjustedAmount = Math.round(numericAmount * ratio * 100) / 100;
  const deltaAmount = Math.round((adjustedAmount - numericAmount) * 100) / 100;
  const changePct = Math.round((ratio - 1) * 10000) / 100;

  return {
    ok: true,
    originalAmount: numericAmount,
    adjustedAmount,
    deltaAmount,
    changePct,
    baseYear: String(toRecord.base_year),
    fromPeriod: formatCpiPeriod(fromRecord.year, fromRecord.month),
    toPeriod: formatCpiPeriod(toRecord.year, toRecord.month),
    fromIndex,
    toIndex,
    sourceName: toRecord.source_name || 'MoSPI / NSO (e-Sankhyiki)',
    sourceUrl: toRecord.source_url || 'https://esankhyiki.mospi.gov.in/',
  };
}
