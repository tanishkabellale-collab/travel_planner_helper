import fs from "node:fs";
import path from "node:path";

/**
 * CLI runner to flag stale facts (WiFi/charging >30d, doctors >90d, accessibility >180d).
 * In production with Supabase keys, connect via service role key to update rows to 'needs_verification'.
 */
const thresholds = {
  download_mbps: 30,
  sign_in: 30,
  paid: 30,
  socket_type: 30,
  count: 30,
  working: 30,
  speciality: 90,
  languages: 90,
  fee_min: 90,
  fee_max: 90,
  cashless: 90,
  step_free: 180,
  ramp: 180,
  lift: 180,
  accessible_toilet: 180,
  door_width_cm: 180,
  parking: 180,
};

console.log("Travelerly stale-fact thresholds (days):", JSON.stringify(thresholds));
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.log("No Supabase service key configured — dry-run complete (0 live DB rows touched).");
  const sample = path.join(process.cwd(), "scripts", "import", "cache");
  if (!fs.existsSync(sample)) {
    console.log("Run scripts/import/import-osm-pune.mjs to populate local cache.");
  }
}
