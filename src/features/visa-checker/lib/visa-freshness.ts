export const VISA_RULES_STALE_DAYS = 30;

export interface VisaRecordFreshness {
  stale: boolean;
  ageDays: number | null;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Checks whether an official visa/permit record has exceeded its freshness window.
 * Missing or malformed timestamps are always treated as stale (never fabricated).
 */
export function isVisaRecordStale(
  checkedAt: string | null | undefined,
  thresholdDays = VISA_RULES_STALE_DAYS,
  nowMs = Date.now(),
): VisaRecordFreshness {
  if (!checkedAt || !Number.isFinite(thresholdDays) || thresholdDays < 0) {
    return { stale: true, ageDays: null };
  }

  const checkedMs = new Date(checkedAt).getTime();
  if (Number.isNaN(checkedMs)) {
    return { stale: true, ageDays: null };
  }

  const ageDays = Math.max(0, Math.floor((nowMs - checkedMs) / MS_PER_DAY));
  return { stale: ageDays > thresholdDays, ageDays };
}

export function formatVisaCheckedDate(iso: string | null | undefined): string {
  if (!iso) return "Not verified / Unknown";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Not verified / Unknown";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
