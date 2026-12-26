export interface RecordFreshness {
  stale: boolean;
  ageDays: number | null;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Checks whether an official rule source record has passed its refresh window.
 * Missing or malformed timestamps are always treated as stale (never fabricated).
 */
export function isRecordStale(
  checkedAt: string | null | undefined,
  thresholdDays: number,
  nowMs = Date.now(),
): RecordFreshness {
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

export function formatCheckedDate(iso: string | null | undefined): string {
  if (!iso) return "Not verified / Unknown";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
