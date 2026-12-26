import type { OfficialStatus } from "@/components/ui/official-source-bar";
import meaOutboundRaw from "../../../data/clean/visas-mea-outbound.json";
import indiaEvisaRaw from "../../../data/clean/visas-india-evisa-fees.json";
import visasCuratedRaw from "../../../data/clean/visas-curated-official.json";
import passportIndexRaw from "../../../data/clean/visas-passport-index.json";
import flightsOfficialRaw from "../../../data/clean/flights-rules-official.json";
import dgcaOtpSummaryRaw from "../../../data/clean/dgca-otp-summary.json";
import paymentsOfficialRaw from "../../../data/clean/payments-charges-official.json";
import insuranceOfficialRaw from "../../../data/clean/insurance-policies-official.json";
import safetyOfficialRaw from "../../../data/clean/safety-official.json";

export interface MeaOutboundRecord {
  id: string;
  sr_no: number;
  passport: string;
  destination: string;
  entry_type: "visa_free" | "visa_on_arrival" | "e_visa" | "embassy_visa" | "unknown";
  remarks: string;
  external_official_link: string | null;
  source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string;
  status: OfficialStatus;
}

export interface IndiaEvisaRecord {
  id: string;
  passport: string;
  destination: string;
  e_tourist: {
    fee_30d_apr_jun_usd: number | null;
    fee_30d_jul_mar_usd: number | null;
    fee_1y_usd: number | null;
    fee_5y_usd: number | null;
  } | null;
  e_business_medical: {
    fee_business_usd: number | null;
    fee_medical_usd: number | null;
    fee_medical_attendant_usd: number | null;
  } | null;
  source_url: string;
  secondary_source_url: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string;
  status: OfficialStatus;
}

export interface CuratedVisaRecord {
  id: string;
  passport: string;
  destination: string;
  purpose: string;
  visa_required: boolean;
  permit_required?: boolean;
  permit_name?: string;
  stay_limit: string;
  fee_display: string;
  fee_amount?: number | null;
  fee_currency?: string;
  earliest_apply?: string;
  documents: string[];
  notes: string;
  source_url: string;
  secondary_source_url?: string;
  publisher: string;
  licence: string;
  published_date: string | null;
  fetched_at: string;
  status: OfficialStatus;
}

export interface PassportIndexData {
  source_url: string;
  publisher: string;
  licence: string;
  fetched_at: string;
  status: OfficialStatus;
  pairs_count: number;
  passports: string[];
  matrix: Record<string, Record<string, string>>;
  note: string;
}

export interface DgcaOtpSummary {
  source_url: string;
  publisher: string;
  licence: string;
  data_period: [string, string];
  fetched_at: string;
  status: OfficialStatus;
  model_eval: {
    best_candidate: string;
    best_candidate_mae: number;
    best_baseline_mae: number;
    beats_baselines: boolean;
  };
  airlines: Array<{
    airline: string;
    active_recently: boolean;
    latest_month: string;
    latest_otp_pct: number;
    days_reported_latest: number;
    overall_days: number;
    mean_otp_12m: number;
    trend_6m: Array<{ month: string; otp_pct: number; days: number }>;
  }>;
}

export const MEA_OUTBOUND = meaOutboundRaw as MeaOutboundRecord[];
export const INDIA_EVISA_FEES = indiaEvisaRaw as IndiaEvisaRecord[];
export const CURATED_VISAS = visasCuratedRaw as CuratedVisaRecord[];
export const PASSPORT_INDEX = passportIndexRaw as PassportIndexData;
export const FLIGHTS_OFFICIAL = flightsOfficialRaw;
export const DGCA_OTP_SUMMARY = dgcaOtpSummaryRaw as DgcaOtpSummary;
export const PAYMENTS_OFFICIAL = paymentsOfficialRaw;
export const INSURANCE_OFFICIAL = insuranceOfficialRaw;
export const SAFETY_OFFICIAL = safetyOfficialRaw;

export interface VisaLookupResult {
  id: string;
  passport: string;
  destination: string;
  purpose: string;
  summary: string;
  stayLimit: string;
  feeDisplay: string;
  documents: string[];
  notes: string;
  sourceUrl: string;
  secondarySourceUrl?: string | null;
  sourceLabel: string;
  checkedAt: string | null;
  status: OfficialStatus;
}

export function lookupVisaChecklist(
  mode: "outbound" | "inbound" | "domestic" | "global",
  country: string,
  purpose: "tourism" | "business" | "medical",
  fromPassport = "India"
): VisaLookupResult | null {
  const norm = country.trim().toLowerCase();
  if (!norm) return null;

  if (mode === "global") {
    const destMap = PASSPORT_INDEX.matrix[fromPassport];
    if (!destMap) return null;
    const matchedKey = Object.keys(destMap).find((k) => k.toLowerCase() === norm);
    if (!matchedKey) return null;
    const rawReq = destMap[matchedKey] ?? "unknown";
    const humanReq = /^\d+$/.test(rawReq)
      ? `Visa-free for up to ${rawReq} days`
      : rawReq.replace(/-/g, " ");
    return {
      id: `pidx-${fromPassport}-${matchedKey}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      passport: fromPassport,
      destination: matchedKey,
      purpose,
      summary: `Secondary index: ${humanReq}`,
      stayLimit: /^\d+$/.test(rawReq) ? `Up to ${rawReq} days (verify officially)` : "Verify on official embassy site",
      feeDisplay: "Unknown (secondary index has no fees)",
      documents: [
        "Passport meeting destination validity rules (often 6 months remaining)",
        "Return/onward ticket and proof of accommodation",
        "Always confirm final requirement & fee on the official embassy/immigration site",
      ],
      notes: PASSPORT_INDEX.note,
      sourceUrl: PASSPORT_INDEX.source_url,
      sourceLabel: PASSPORT_INDEX.publisher,
      checkedAt: PASSPORT_INDEX.fetched_at,
      status: "needs_verification",
    };
  }

  if (mode === "domestic") {
    const match = CURATED_VISAS.find(
      (c) => c.passport === "India (Domestic)" && c.destination.toLowerCase() === norm
    );
    if (!match) return null;
    return {
      id: match.id,
      passport: match.passport,
      destination: match.destination,
      purpose,
      summary: match.permit_required
        ? `${match.permit_name || "Permit"} required for entry`
        : "Check official state portal",
      stayLimit: match.stay_limit,
      feeDisplay: match.fee_display,
      documents: match.documents,
      notes: match.notes,
      sourceUrl: match.source_url,
      sourceLabel: match.publisher,
      checkedAt: match.fetched_at,
      status: match.status,
    };
  }

  if (mode === "inbound") {
    const rec = INDIA_EVISA_FEES.find((r) => r.passport.toLowerCase() === norm);
    if (!rec) return null;
    let feeDisplay = "Unknown";
    let stayLimit = "Unknown — verify on indianvisaonline.gov.in";
    if (purpose === "tourism" && rec.e_tourist) {
      const t = rec.e_tourist;
      feeDisplay = `30d Apr–Jun: ${t.fee_30d_apr_jun_usd !== null ? `$${t.fee_30d_apr_jun_usd}` : "Unknown"} · 30d Jul–Mar: ${t.fee_30d_jul_mar_usd !== null ? `$${t.fee_30d_jul_mar_usd}` : "Unknown"} · 1y: ${t.fee_1y_usd !== null ? `$${t.fee_1y_usd}` : "Unknown"} · 5y: ${t.fee_5y_usd !== null ? `$${t.fee_5y_usd}` : "Unknown"}`;
      stayLimit = "30 days (30d e-TV); 1-year / 5-year stay limits vary by nationality — verify on portal";
    } else if (purpose === "business" && rec.e_business_medical) {
      const b = rec.e_business_medical;
      feeDisplay =
        b.fee_business_usd !== null ? `US $${b.fee_business_usd} (e-Business)` : "Not listed / Unknown";
      stayLimit = "Verify continuous stay limit on indianvisaonline.gov.in";
    } else if (purpose === "medical" && rec.e_business_medical) {
      const m = rec.e_business_medical;
      feeDisplay = `e-Medical: ${m.fee_medical_usd !== null ? `US $${m.fee_medical_usd}` : "Unknown"} · Attendant: ${m.fee_medical_attendant_usd !== null ? `US $${m.fee_medical_attendant_usd}` : "Unknown"}`;
      stayLimit = "Verify stay limit and hospital letter rules on indianvisaonline.gov.in";
    }

    return {
      id: `${rec.id}-${purpose}`,
      passport: rec.passport,
      destination: "India (e-Visa)",
      purpose,
      summary: `Official MHA e-Visa fee schedule for ${rec.passport} passport holders`,
      stayLimit,
      feeDisplay,
      documents: [
        "Passport valid per indianvisaonline.gov.in instructions (with blank pages)",
        "Digital photograph & passport bio page scan",
        purpose === "business"
          ? "Business card / invitation letter from Indian host company"
          : purpose === "medical"
            ? "Letter from recognised Indian hospital on official letterhead"
            : "Return/onward ticket and proof of funds (may be checked on arrival)",
        "Do not use unofficial paid agents claiming 'express' government fees",
      ],
      notes: "Source is the official MHA e-Visa fee PDF. Payment gateway bank charges may apply separately.",
      sourceUrl: purpose === "tourism" ? rec.source_url : rec.secondary_source_url,
      secondarySourceUrl: "https://indianvisaonline.gov.in/evisa/tvoa.html",
      sourceLabel: rec.publisher,
      checkedAt: rec.fetched_at,
      status: rec.status,
    };
  }

  // Outbound: Indian ordinary passport -> curated official first, then MEA, then MIT secondary index
  const curated = CURATED_VISAS.find(
    (c) => c.passport === "India" && c.destination.toLowerCase() === norm
  );
  if (curated) {
    return {
      id: curated.id,
      passport: "India (Ordinary)",
      destination: curated.destination,
      purpose,
      summary:
        purpose === "tourism"
          ? curated.visa_required
            ? `Visa required (${curated.destination})`
            : "No advance visa listed"
          : `Tourism rules shown below; verify ${purpose} rules directly on official embassy/immigration site`,
      stayLimit: curated.stay_limit,
      feeDisplay: purpose === "tourism" ? curated.fee_display : "Unknown (check official portal for this purpose)",
      documents: curated.documents,
      notes: curated.notes,
      sourceUrl: curated.source_url,
      secondarySourceUrl: curated.secondary_source_url || "https://www.mea.gov.in/vffin",
      sourceLabel: curated.publisher,
      checkedAt: curated.fetched_at,
      status: purpose === "tourism" ? curated.status : "needs_verification",
    };
  }

  const mea = MEA_OUTBOUND.find((m) => m.destination.toLowerCase() === norm);
  if (mea) {
    const typeLabel: Record<MeaOutboundRecord["entry_type"], string> = {
      visa_free: "Visa-free entry mentioned in MEA table",
      visa_on_arrival: "Visa on arrival mentioned in MEA table",
      e_visa: "e-Visa mentioned in MEA table",
      embassy_visa: "Embassy/consulate visa mentioned in MEA table",
      unknown: "Remarks blank or not specified in MEA table (Unknown)",
    };

    return {
      id: mea.id,
      passport: mea.passport,
      destination: mea.destination,
      purpose,
      summary: typeLabel[mea.entry_type],
      stayLimit: "See MEA remarks below; confirm exact days with destination immigration",
      feeDisplay: "Unknown (check destination embassy/immigration portal)",
      documents: [
        "Valid Indian ordinary passport (check 6-month validity rule with destination)",
        "Confirmed return/onward travel and accommodation proof",
        "Verify exact checklist & fee directly on the destination's official embassy/immigration site",
      ],
      notes: mea.remarks,
      sourceUrl: mea.external_official_link || mea.source_url,
      secondarySourceUrl: mea.source_url,
      sourceLabel: mea.external_official_link ? "Official destination link (via MEA)" : mea.publisher,
      checkedAt: mea.fetched_at,
      status: mea.status,
    };
  }

  // Fallback to MIT secondary index
  return lookupVisaChecklist("global", country, purpose, "India");
}
