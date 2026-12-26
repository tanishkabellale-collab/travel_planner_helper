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
};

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
