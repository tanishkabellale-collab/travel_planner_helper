#!/usr/bin/env node
/**
 * Automated read-only health & SHA-256 drift check for official government
 * and insurer source URLs powering Dhruv's 5 Travelerly features (#2, #12, #14, #15, #17).
 *
 * Usage:
 *   node scripts/refresh/check-official-sources.mjs
 *   node scripts/refresh/check-official-sources.mjs --write docs/SOURCE_HEALTH.json
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const STALE_DAYS = 30;
const REQUEST_TIMEOUT_MS = 15000;
const USER_AGENT =
  "SafarGoOfficialSourceMonitor/1.0 (https://github.com/tanishkabellale-collab/travel_planner_helper)";

const SOURCES = [
  // #12 Currency & Payments
  {
    feature: "#12 Currency",
    id: "pib_upi_international",
    label: "PIB UPI International Factsheet",
    url: "https://www.pib.gov.in/FactsheetDetails.aspx?Id=150962&reg=48&lang=2",
    lastVerified: "2026-12-30",
  },
  {
    feature: "#12 Currency",
    id: "frankfurter_fx_api",
    label: "Frankfurter ECB Reference Rates API",
    url: "https://api.frankfurter.dev/v1/latest?base=INR&symbols=USD,EUR,GBP",
    lastVerified: "2026-12-30",
  },
  // #14 Visa & Entry
  {
    feature: "#14 Visa",
    id: "mea_visa_facility",
    label: "MEA Visa Facility Portal",
    url: "https://www.mea.gov.in/vffin",
    lastVerified: "2026-12-26",
  },
  {
    feature: "#14 Visa",
    id: "uk_standard_visitor",
    label: "UK GOV.UK Standard Visitor",
    url: "https://www.gov.uk/standard-visitor",
    lastVerified: "2026-12-26",
  },
  {
    feature: "#14 Visa",
    id: "india_evisa_portal",
    label: "MHA Indian Visa Online",
    url: "https://indianvisaonline.gov.in/evisa/tvoa.html",
    lastVerified: "2026-12-26",
  },
  // #15 Flight & Baggage
  {
    feature: "#15 Flights",
    id: "sansad_baggage_q3446",
    label: "Lok Sabha Q. 3446 (Domestic Rs 20,000 Baggage Cap)",
    url: "https://sansad.in/getFile/lsapps/loksabhaquestions/annex/187/AU3446_7Wo3BC.pdf?source=lsapps",
    lastVerified: "2026-12-30",
  },
  {
    feature: "#15 Flights",
    id: "cta_montreal_limits",
    label: "CTA Montreal Convention Limits (1,519 SDR)",
    url: "https://otc-cta.gc.ca/eng/limits-liability-passengers-and-goods",
    lastVerified: "2026-12-26",
  },
  {
    feature: "#15 Flights",
    id: "airsewa_portal",
    label: "MoCA AirSewa Portal",
    url: "https://airsewa.gov.in/",
    lastVerified: "2026-12-26",
  },
  // #17 Travel Insurance
  {
    feature: "#17 Insurance",
    id: "irdai_bima_bharosa",
    label: "IRDAI Bima Bharosa Portal",
    url: "https://bimabharosa.irdai.gov.in/",
    lastVerified: "2026-12-26",
  },
  {
    feature: "#17 Insurance",
    id: "niva_bupa_travelassure",
    label: "Niva Bupa TravelAssure PDF",
    url: "https://transactions.nivabupa.com/pages/doc/policy_wording/TravelAssure-Policy-Wording.pdf?v=1.5",
    lastVerified: "2026-12-30",
  },
  {
    feature: "#17 Insurance",
    id: "star_health_cis",
    label: "Star Health Travel Protect CIS PDF",
    url: "https://d28c6jni2fmamz.cloudfront.net/CIS_Star_Travel_Protect_Insurance_Policy_V_1_7576e5bb8d.pdf",
    lastVerified: "2026-12-30",
  },
  {
    feature: "#17 Insurance",
    id: "new_india_travel_ease",
    label: "New India Overseas Travel Ease PDF",
    url: "https://www.newindia.co.in/assets/docs/know-more/travel/overseas-travel-policy/Policy%20Clause%20Overseas%20Travel%20Ease%20Policy%20(Business%20&%20Holiday)%20110520222.pdf",
    lastVerified: "2026-12-30",
  },
  {
    feature: "#17 Insurance",
    id: "chola_ms_global_travel",
    label: "Chola MS Global Travel Insurance PDF",
    url: "https://www.cholainsurance.com/documents/20121/o/Global%20Travel%20Insurance%20CHOTIOP26037V012526-Policywording.pdf/56c81571-b849-4a5b-3666-3238706b28f8",
    lastVerified: "2026-12-30",
  },
  {
    feature: "#2 Safety",
    id: "wcd_osc_dashboard",
    label: "MWCD Sakhi One Stop Centre Dashboard",
    url: "https://wcd.gov.in/osc-dashboard",
    lastVerified: "2026-12-30",
  },
  {
    feature: "#2 Safety",
    id: "ncrb_cii",
    label: "NCRB Crime in India Portal",
    url: "https://ncrb.gov.in/crime-in-india.html",
    lastVerified: "2026-12-30",
  },
];

function computeAgeDays(isoDate, nowMs) {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(ms)) return null;
  return Math.max(0, Math.floor((nowMs - ms) / 86_400_000));
}

async function checkSource(source, nowMs) {
  const ageDays = computeAgeDays(source.lastVerified, nowMs);
  const stale = ageDays === null || ageDays > STALE_DAYS;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(source.url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT },
    });
    const contentType = res.headers.get("content-type") ?? "unknown";
    const buffer = Buffer.from(await res.arrayBuffer());
    const sha256 = createHash("sha256").update(buffer).digest("hex").slice(0, 16);
    return {
      ...source,
      ok: res.ok,
      httpStatus: res.status,
      contentType: contentType.split(";")[0],
      bytes: buffer.byteLength,
      sha256Prefix: sha256,
      ageDays,
      stale,
      checkedAt: new Date(nowMs).toISOString(),
    };
  } catch (err) {
    return {
      ...source,
      ok: false,
      httpStatus: null,
      contentType: null,
      bytes: 0,
      sha256Prefix: null,
      ageDays,
      stale,
      error: err instanceof Error ? err.message : String(err),
      checkedAt: new Date(nowMs).toISOString(),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function main() {
  const writeIdx = process.argv.indexOf("--write");
  const outPath = writeIdx >= 0 ? process.argv[writeIdx + 1] : null;
  const nowMs = Date.now();

  const results = [];
  for (const src of SOURCES) {
    const entry = await checkSource(src, nowMs);
    results.push(entry);
    const statusTag = entry.ok ? `HTTP ${entry.httpStatus}` : `FAIL (${entry.httpStatus ?? entry.error})`;
    const staleTag = entry.stale ? " [STALE >30d]" : "";
    console.log(
      `${entry.feature.padEnd(14)} | ${entry.id.padEnd(24)} | ${statusTag.padEnd(12)} | ${String(entry.bytes).padStart(8)} B | sha256:${entry.sha256Prefix ?? "none"}${staleTag}`,
    );
  }

  const summary = {
    generatedAt: new Date(nowMs).toISOString(),
    staleThresholdDays: STALE_DAYS,
    total: results.length,
    reachable: results.filter((r) => r.ok).length,
    unreachable: results.filter((r) => !r.ok).length,
    staleCount: results.filter((r) => r.stale).length,
    results,
  };

  console.log(
    `\nSummary: ${summary.reachable}/${summary.total} reachable, ${summary.unreachable} failed, ${summary.staleCount} stale (> ${STALE_DAYS}d).`,
  );

  if (outPath) {
    const target = resolve(outPath);
    writeFileSync(target, `${JSON.stringify(summary, null, 2)}\n`, "utf8");
    console.log(`Wrote report to ${target}`);
  }
}

main().catch((err) => {
  console.error("Source check failed:", err);
  process.exitCode = 1;
});
