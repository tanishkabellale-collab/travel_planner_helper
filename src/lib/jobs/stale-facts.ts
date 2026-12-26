import type { FactRecord } from "../types";

export const STALE_THRESHOLDS_DAYS: Record<string, number> = {
  // WiFi and charging: 30 days
  download_mbps: 30,
  sign_in: 30,
  paid: 30,
  socket_type: 30,
  count: 30,
  working: 30,
  // Doctors: 90 days
  speciality: 90,
  languages: 90,
  fee_min: 90,
  fee_max: 90,
  cashless: 90,
  // Accessibility: 180 days
  step_free: 180,
  ramp: 180,
  lift: 180,
  accessible_toilet: 180,
  door_width_cm: 180,
  parking: 180,
  // Stage 2 official travel rules & rates
  fx_rate: 1,
  reference_rate: 1,
  visa_rule: 30,
  flight_rule: 30,
  bank_fee: 30,
  lrs_rule: 30,
  insurance_wording: 30,
  crime_stats: 365,
};

/**
 * Check whether an official rule/dataset record is older than its refresh window.
 * Never invents a check date — missing/invalid checked_at is treated as stale.
 */
export function isRecordStale(
  checkedAt: string | null | undefined,
  thresholdDays: number,
  nowMs = Date.now()
): { stale: boolean; ageDays: number | null } {
  if (!checkedAt) return { stale: true, ageDays: null };
  const checkedMs = new Date(checkedAt).getTime();
  if (Number.isNaN(checkedMs)) return { stale: true, ageDays: null };
  const ageDays = Math.max(0, Math.floor((nowMs - checkedMs) / (1000 * 60 * 60 * 24)));
  return { stale: ageDays > thresholdDays, ageDays };
}

export function formatCheckedDate(iso: string | null | undefined): string {
  if (!iso) return "Unknown";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export interface StaleFactResult {
  factId: string;
  key: string;
  ageDays: number;
  thresholdDays: number;
}

/**
 * Pure helper to determine which verified facts have passed their freshness threshold.
 * Never invents a check date — facts with no checked_at are treated as needing verification.
 */
export function findStaleFacts(
  facts: Pick<FactRecord, "id" | "key" | "status" | "checked_at">[],
  nowMs = Date.now()
): StaleFactResult[] {
  const stale: StaleFactResult[] = [];
  for (const f of facts) {
    if (f.status !== "verified") continue;
    const thresholdDays = STALE_THRESHOLDS_DAYS[f.key];
    if (!thresholdDays) continue;

    if (!f.checked_at) {
      stale.push({ factId: f.id, key: f.key, ageDays: Infinity, thresholdDays });
      continue;
    }

    const checkedMs = new Date(f.checked_at).getTime();
    if (Number.isNaN(checkedMs)) continue;
    const ageDays = (nowMs - checkedMs) / (1000 * 60 * 60 * 24);
    if (ageDays > thresholdDays) {
      stale.push({
        factId: f.id,
        key: f.key,
        ageDays: Math.floor(ageDays),
        thresholdDays,
      });
    }
  }
  return stale;
}
