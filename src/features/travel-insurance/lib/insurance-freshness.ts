export interface InsuranceRecordFreshness {
  stale: boolean;
  ageDays: number | null;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function isInsuranceRecordStale(
  checkedAt: string | null | undefined,
  thresholdDays = 30,
  nowMs = Date.now(),
): InsuranceRecordFreshness {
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

export function formatInsuranceCheckedDate(iso: string | null | undefined): string {
  if (!iso) return "Not verified / Unknown";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Not verified / Unknown";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
