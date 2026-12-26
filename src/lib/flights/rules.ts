import type { OfficialStatus } from "@/components/ui/official-source-bar";

export type FlightIncident =
  | "denied_boarding"
  | "cancellation"
  | "delay"
  | "downgrade"
  | "refund"
  | "baggage";

export type FlightScope = "domestic" | "international";

export type NoticeWindow =
  | "lt_24h"
  | "24h_to_2w"
  | "gt_2w"
  | "alt_within_1h"
  | "alt_1h_to_24h"
  | "alt_gt_24h"
  | "passenger_declines_alt"
  | "delay_2h_to_6h"
  | "delay_gt_6h"
  | "delay_gt_6h_night"
  | "delay_gt_24h"
  | "lookin_48h"
  | "name_error_24h"
  | "card_refund"
  | "cash_refund"
  | "agent_refund"
  | "bag_lost_or_damaged";

export interface FlightRuleInput {
  incident: FlightIncident;
  scope: FlightScope;
  notice: NoticeWindow;
  blockTimeHours?: number;
  distanceKm?: number;
  extraordinaryCircumstance?: boolean;
  contactDetailsProvided?: boolean;
}

export interface FlightRuleResult {
  title: string;
  entitlement: string;
  compensationRule: string;
  citation: string;
  sourceUrl: string;
  status: OfficialStatus;
  evidenceToKeep: string[];
  complaintSteps: string[];
  exceptions: string[];
}

const M4_URL =
  "https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=we1PSlOuQhYdHcwKKrm7ew%3D%3D";
const M2_URL =
  "https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=NEYrfyUarqXt9W7QigEe3Q%3D%3D&baseLocale=en_US";
const MONTREAL_URL =
  "https://www.icao.int/secretariat/legal/Pages/2024-Review-of-Limits-of-Liability.aspx";

const COMMON_STEPS = [
  "Ask the airline counter for written confirmation of the reason, time, and revised flight/refund offer.",
  "File a complaint directly with the airline's Nodal Officer (obtain a unique complaint reference number).",
  "If unresolved, lodge a grievance on the official AirSewa portal or app (https://airsewa.gov.in/).",
  "If still unresolved, escalate to statutory consumer forums or courts under applicable law.",
];

const COMMON_EVIDENCE = [
  "Ticket / PNR confirmation and boarding pass (digital or printed)",
  "Screenshots or SMS/email timestamps showing airline notifications",
  "Written airline certificate/stamp noting delay, cancellation, or denied boarding reason",
  "Receipts for meals, local transfers, or hotel expenses if paid out of pocket",
];

/**
 * Pure deterministic rule engine derived ONLY from fetched DGCA CAR PDFs
 * (Section 3, Series M, Part IV Rev. 4 & Part II Ticket Refunds).
 * Montreal Convention international baggage limit is honestly flagged needs_verification
 * because icao.int returned HTTP 403 during Stage 1 fetch.
 */
export function evaluateFlightRights(input: FlightRuleInput): FlightRuleResult {
  const {
    incident,
    scope,
    notice,
    blockTimeHours = 2,
    distanceKm = 2000,
    extraordinaryCircumstance = false,
    contactDetailsProvided = true,
  } = input;

  const foreignNote =
    scope === "international"
      ? ["Foreign carriers may apply country-of-origin rules or DGCA CAR rates (Para 3.6.1 / 3(k))."]
      : [];

  /* -------------------------- DENIED BOARDING -------------------------- */
  if (incident === "denied_boarding") {
    if (notice === "alt_within_1h") {
      return {
        title: "Denied boarding — alternate flight within 1 hour",
        entitlement: "Alternate flight arranged within 1 hour of original departure.",
        compensationRule: "No financial compensation required under Para 3.2.2.",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.2.2",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Airline must ask for volunteers first where practical (Para 3.2.1).",
          "Does not apply if refusal was for health, safety, security, or inadequate travel docs (Para 2.6).",
          ...foreignNote,
        ],
      };
    }
    if (notice === "alt_1h_to_24h") {
      return {
        title: "Denied boarding — alternate flight within 24 hours",
        entitlement: "Alternate flight departing within 24 hours + cash/bank-transfer compensation (vouchers only with signed agreement).",
        compensationRule:
          "200% of booked one-way basic fare + airline fuel charge, capped at INR 10,000.",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.2.2(a) & 3.7.1",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: ["Connecting flights delayed ≥3h at final destination qualify on leg 1 (Para 3.2.3).", ...foreignNote],
      };
    }
    if (notice === "alt_gt_24h") {
      return {
        title: "Denied boarding — alternate flight after 24 hours",
        entitlement: "Alternate flight departing >24 hours later + compensation.",
        compensationRule:
          "400% of booked one-way basic fare + airline fuel charge, capped at INR 20,000.",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.2.2(b) & 3.7.1",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: foreignNote,
      };
    }
    return {
      title: "Denied boarding — passenger declines alternate flight",
      entitlement: "Full refund of ticket value + involuntary denied boarding compensation.",
      compensationRule:
        "Full refund + 400% of booked one-way basic fare + airline fuel charge, capped at INR 20,000.",
      citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.2.2(c) & 3.7.1",
      sourceUrl: M4_URL,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: foreignNote,
    };
  }

  /* --------------------------- CANCELLATION ---------------------------- */
  if (incident === "cancellation") {
    if (notice === "gt_2w") {
      return {
        title: "Cancellation — informed at least 2 weeks ahead",
        entitlement: "Alternate flight or full refund, as acceptable to the passenger.",
        compensationRule: "No additional cash compensation required (Para 3.3.1).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.3.1",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: foreignNote,
      };
    }
    if (notice === "24h_to_2w") {
      return {
        title: "Cancellation — informed between 24 hours and 2 weeks ahead",
        entitlement: "Alternate flight or full refund, as acceptable to the passenger.",
        compensationRule: "No additional cash compensation required (Para 3.3.1).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.3.1",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: foreignNote,
      };
    }
    if (extraordinaryCircumstance) {
      return {
        title: "Cancellation — extraordinary circumstance / force majeure",
        entitlement: "Alternate flight or refund in accordance with CAR M Part II.",
        compensationRule:
          "No financial compensation payable for events beyond airline control (ATC, weather, political instability, security, strikes — Para 1.4, 1.5, 3.3.4).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 1.4, 1.5 & 3.3.4",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: foreignNote,
      };
    }
    if (!contactDetailsProvided) {
      return {
        title: "Cancellation — contact details not provided at booking",
        entitlement: "Refund or reasonable alternate travel + meals/refreshments while waiting at airport.",
        compensationRule:
          "No financial compensation payable if email/phone was not provided at booking (Para 3.3.3).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.3.3",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: foreignNote,
      };
    }
    const tier =
      blockTimeHours <= 1
        ? "INR 5,000 or booked one-way basic fare + airline fuel charge, whichever is less (block time ≤ 1 hour)."
        : blockTimeHours <= 2
          ? "INR 7,500 or booked one-way basic fare + airline fuel charge, whichever is less (block time > 1 to ≤ 2 hours)."
          : "INR 10,000 or booked one-way basic fare + airline fuel charge, whichever is less (block time > 2 hours).";
    return {
      title: "Cancellation — less than 24 hours notice (or missed same-ticket connection)",
      entitlement:
        "Alternate flight or full refund + meals/refreshments if already reported at airport (Para 3.8.1(a)).",
      compensationRule: tier,
      citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.3.2",
      sourceUrl: M4_URL,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: ["Refund timing follows CAR Section 3, Series M, Part II (Para 3.3.5).", ...foreignNote],
    };
  }

  /* ------------------------------ DELAYS ------------------------------- */
  if (incident === "delay") {
    if (extraordinaryCircumstance) {
      return {
        title: "Delay — extraordinary circumstance / force majeure",
        entitlement: "Monitor airline updates; Para 3.8 free facilities are exempted for extraordinary causes.",
        compensationRule:
          "No obligation for Para 3.8 facilities when caused by ATC, weather, security, or force majeure (Para 3.4.4).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 1.4, 1.5 & 3.4.4",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: ["Burden of proof on when passenger was informed lies with the airline (Para 3.4.5).", ...foreignNote],
      };
    }
    if (notice === "delay_gt_24h" || notice === "delay_gt_6h_night") {
      return {
        title:
          notice === "delay_gt_24h"
            ? "Delay over 24 hours"
            : "Delay over 6 hours (scheduled departure 20:00–03:00)",
        entitlement:
          "Free hotel accommodation including transfers (Para 3.8.1(b)), plus meals/refreshments for wait time.",
        compensationRule: "Care & accommodation obligation (no separate flat cash delay formula in CAR M4).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.4.3 & 3.8.1(b)",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: ["Extraordinary circumstances exempt Para 3.8 facilities (Para 3.4.4).", ...foreignNote],
      };
    }
    if (notice === "delay_gt_6h" && scope === "domestic") {
      return {
        title: "Domestic flight delay over 6 hours",
        entitlement:
          "Option of either an alternate flight within 6 hours OR a full refund of ticket, plus waiting meals/refreshments.",
        compensationRule: "Alternate flight / full refund option (Para 3.4.2).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.4.2 & 3.8.1(a)",
        sourceUrl: M4_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: ["Applies to delays from published STD or revised time communicated >24h earlier.", ...foreignNote],
      };
    }
    const mealThreshold =
      blockTimeHours <= 2.5 ? "2 hours" : blockTimeHours <= 5 ? "3 hours" : "4 hours";
    return {
      title: `Flight delay — meals & refreshments (${mealThreshold} threshold)`,
      entitlement: `Free meals and refreshments in relation to waiting time once expected delay reaches ${mealThreshold} or more.`,
      compensationRule: `Thresholds: ≤2.5h block → 2h delay; >2.5–5h → 3h delay; >5h → 4h delay (Para 3.4.1).`,
      citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.4.1 & 3.8.1(a)",
      sourceUrl: M4_URL,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: ["Persons with reduced mobility must receive particular attention (Para 3.8.2).", ...foreignNote],
    };
  }

  /* ----------------------------- DOWNGRADE ----------------------------- */
  if (incident === "downgrade") {
    let pct = 75;
    let label = "Domestic sector: 75% of ticket cost including taxes.";
    if (scope === "international") {
      if (distanceKm <= 1500) {
        pct = 30;
        label = "International ≤1,500 km: 30% of ticket cost including taxes.";
      } else if (distanceKm <= 3500) {
        pct = 50;
        label = "International >1,500 km to 3,500 km: 50% of ticket cost including taxes.";
      } else {
        pct = 75;
        label = "International >3,500 km: 75% of ticket cost including taxes.";
      }
    }
    return {
      title: `Involuntary downgrade — ${pct}% reimbursement`,
      entitlement: `Reimbursement of ${pct}% of ticket cost (including taxes) for carriage in a lower class.`,
      compensationRule: label,
      citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.5.1",
      sourceUrl: M4_URL,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: foreignNote,
    };
  }

  /* ------------------------------ REFUNDS ------------------------------ */
  if (incident === "refund") {
    if (notice === "lookin_48h") {
      return {
        title: "48-hour Look-in option (direct website booking)",
        entitlement:
          "Cancel or amend within 48 hours of booking without additional penalty (only prevailing fare difference for amendments).",
        compensationRule:
          "Not available if departure is <5 days (domestic) or <15 days (international) from booking date.",
        citation: "DGCA CAR Section 3, Series M, Part II, Para 3(e)",
        sourceUrl: M2_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Applies to bookings made directly through the airline website.",
          "Statutory taxes + UDF/ADF/PSF are always refundable even on non-refundable fares (Para 3(d)).",
          "PDF has an internal header date discrepancy (2008 / Feb 2019); verify latest revision on DGCA.",
        ],
      };
    }
    if (notice === "name_error_24h") {
      return {
        title: "Same-person name correction within 24 hours",
        entitlement:
          "No additional fee when a spelling/name error for the same passenger is reported within 24 hours of direct airline-website booking.",
        compensationRule: "INR 0 extra charge for same-person correction (Para 3(l)).",
        citation: "DGCA CAR Section 3, Series M, Part II, Para 3(l)",
        sourceUrl: M2_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: ["Direct airline website bookings only."],
      };
    }
    if (notice === "cash_refund") {
      return {
        title: "Cash ticket refund",
        entitlement: "Refund made immediately at the airline office where the ticket was purchased.",
        compensationRule:
          "No extra refund-processing fee (Para 3(j)). Cancellation fee capped at basic fare + fuel surcharge (Para 3(i)).",
        citation: "DGCA CAR Section 3, Series M, Part II, Para 3(b), 3(d), 3(i) & 3(j)",
        sourceUrl: M2_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: ["Credit shell is passenger's prerogative, never default (Para 3(f)).", ...foreignNote],
      };
    }
    if (notice === "agent_refund") {
      return {
        title: "Travel agent / portal ticket refund",
        entitlement:
          "Onus lies on the airline; refund process must be completed within 21 working days.",
        compensationRule:
          "All statutory taxes + UDF/ADF/PSF must be refunded even for promo/non-refundable fares (Para 3(d)).",
        citation: "DGCA CAR Section 3, Series M, Part II, Para 3(c) & 3(d)",
        sourceUrl: M2_URL,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: ["Fully disclosed agent service charges are excluded from the Para 3(i) cap.", ...foreignNote],
      };
    }
    return {
      title: "Credit card ticket refund",
      entitlement: "Refund credited back to the cardholder account within 7 days of cancellation.",
      compensationRule:
        "All statutory taxes + UDF/ADF/PSF refundable even on non-refundable/no-show fares (Para 3(d)). No refund processing fee (Para 3(j)).",
      citation: "DGCA CAR Section 3, Series M, Part II, Para 3(a), 3(d), 3(f) & 3(j)",
      sourceUrl: M2_URL,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: foreignNote,
    };
  }

  /* ------------------------------ BAGGAGE ------------------------------ */
  return {
    title:
      scope === "international"
        ? "International baggage loss, damage, or delay (Montreal Convention)"
        : "Domestic baggage loss, damage, or delay",
    entitlement:
      scope === "international"
        ? "Report immediately at the airport baggage counter and obtain a Property Irregularity Report (PIR) before leaving the arrivals hall."
        : "Report immediately at the airline counter and obtain a PIR / written report before leaving arrivals. Check airline Conditions of Carriage for domestic INR liability limits.",
    compensationRule:
      scope === "international"
        ? "Unknown (needs verification): Direct ICAO 2024 review page returned HTTP 403 during fetch. Verify the updated Montreal Convention Article 22(2) SDR limit directly with ICAO or your airline."
        : "Domestic statutory cap not extracted from fetched PDFs (Unknown) — check airline tariff and Carriage by Air Act rules.",
    citation:
      scope === "international"
        ? "Montreal Convention 1999, Article 22(2) — NOT OBTAINED as raw file (HTTP 403)"
        : "Check airline Conditions of Carriage & AirSewa guidance",
    sourceUrl: scope === "international" ? MONTREAL_URL : "https://airsewa.gov.in/",
    status: scope === "international" ? "needs_verification" : "unknown",
    evidenceToKeep: [
      "Baggage tag sticker & boarding pass",
      "Property Irregularity Report (PIR) issued at arrivals",
      "Itemised list and receipts of damaged/missing contents and essential purchases",
      "Photos of damaged suitcase taken before leaving the airport",
    ],
    complaintSteps: COMMON_STEPS,
    exceptions: [
      "Carry lithium batteries and power banks in cabin baggage only.",
      "Do not pack valuables, cash, medication, or passports in checked bags.",
    ],
  };
}
