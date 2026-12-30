import { FLIGHT_OFFICIAL_SOURCES } from "../data/flights-official-data";
import type {
  FlightIncident,
  FlightQueryParseResult,
  FlightRuleInput,
  FlightRuleResult,
  FlightScope,
  NoticeWindow,
} from "../types";

export const INCIDENT_OPTIONS: readonly {
  id: FlightIncident;
  label: string;
  shortHint: string;
}[] = [
  {
    id: "denied_boarding",
    label: "Denied boarding",
    shortHint: "Bumped despite confirmed check-in",
  },
  {
    id: "cancellation",
    label: "Flight cancellation",
    shortHint: "Cancelled flight or missed single-ticket connection",
  },
  {
    id: "delay",
    label: "Flight delay",
    shortHint: "Tarmac/terminal waits, meals & overnight care",
  },
  {
    id: "downgrade",
    label: "Downgrade",
    shortHint: "Placed in a lower cabin class than ticketed",
  },
  {
    id: "refund",
    label: "Refund & Look-in",
    shortHint: "Card, cash, portal refunds & look-in conditions",
  },
  {
    id: "baggage",
    label: "Baggage issues",
    shortHint: "Lost, delayed, or damaged checked luggage",
  },
];

export const NOTICE_OPTIONS: Record<
  FlightIncident,
  readonly { id: NoticeWindow; label: string }[]
> = {
  denied_boarding: [
    { id: "alt_within_1h", label: "Alternate flight within 1 hour" },
    { id: "alt_1h_to_24h", label: "Alternate flight in 1–24 hours" },
    { id: "alt_gt_24h", label: "Alternate flight after 24 hours" },
    { id: "passenger_declines_alt", label: "Passenger declines alternate flight" },
  ],
  cancellation: [
    { id: "lt_24h", label: "Less than 24 hours notice / missed connection" },
    { id: "24h_to_2w", label: "24 hours to 2 weeks notice" },
    { id: "gt_2w", label: "More than 2 weeks notice" },
  ],
  delay: [
    { id: "delay_2h_to_6h", label: "2 to 6 hours delay" },
    { id: "delay_gt_6h", label: "More than 6 hours (daytime)" },
    { id: "delay_gt_6h_night", label: "More than 6 hours (scheduled 20:00–03:00)" },
    { id: "delay_gt_24h", label: "More than 24 hours delay" },
  ],
  downgrade: [{ id: "lt_24h", label: "Involuntary downgrade at check-in or gate" }],
  refund: [
    { id: "card_refund", label: "Paid by credit card" },
    { id: "cash_refund", label: "Paid by cash at airline office" },
    { id: "agent_refund", label: "Booked via travel agent / OTA portal" },
    { id: "lookin_48h", label: "48-hour look-in cancellation or amendment" },
    { id: "name_error_24h", label: "Same-person name correction within 24 hours" },
  ],
  baggage: [{ id: "bag_lost_or_damaged", label: "Checked bag lost, delayed, or damaged" }],
};

export const DEFAULT_FLIGHT_INPUT: Required<FlightRuleInput> = {
  incident: "cancellation",
  scope: "domestic",
  notice: "lt_24h",
  blockTimeHours: 2.5,
  distanceKm: 2000,
  extraordinaryCircumstance: false,
  contactDetailsProvided: true,
};

const VALID_INCIDENTS = new Set<FlightIncident>(INCIDENT_OPTIONS.map((item) => item.id));
const VALID_SCOPES = new Set<FlightScope>(["domestic", "international"]);

const COMMON_EVIDENCE: readonly string[] = [
  "Ticket / PNR confirmation and boarding pass (digital or printed)",
  "Screenshots or SMS/email timestamps showing airline notifications",
  "Written airline certificate or desk stamp noting delay, cancellation, or denied boarding reason",
  "Itemized receipts for meals, local transfers, or hotel accommodation if paid out of pocket",
];

const BAGGAGE_EVIDENCE: readonly string[] = [
  "Checked baggage tag sticker and boarding pass",
  "Property Irregularity Report (PIR) issued at arrivals before exiting the hall",
  "Itemized list and purchase receipts for delayed essentials or damaged contents",
  "Date-stamped photos of external/internal suitcase damage taken at the airport",
];

const COMMON_STEPS: readonly string[] = [
  "Request written confirmation at the airline counter stating the disruption reason, timestamps, and offered alternate/refund.",
  "File a grievance directly with the airline's Nodal Officer and record the unique complaint reference number.",
  "If unresolved, lodge an escalation on the Government of India AirSewa portal or mobile app (https://airsewa.gov.in/).",
  "If still unresolved, escalate to statutory consumer redressal forums with your PNR, PIR/certificate, and receipts.",
];

export function isValidNoticeForIncident(incident: FlightIncident, notice: string): boolean {
  return NOTICE_OPTIONS[incident].some((option) => option.id === notice);
}

export function getDefaultNoticeForIncident(incident: FlightIncident): NoticeWindow {
  const firstOption = NOTICE_OPTIONS[incident][0];
  return firstOption ? firstOption.id : "lt_24h";
}

export function validateFlightRuleInput(input: FlightRuleInput): void {
  if (!VALID_INCIDENTS.has(input.incident)) {
    throw new RangeError(`Unsupported flight incident category: ${String(input.incident)}`);
  }
  if (!VALID_SCOPES.has(input.scope)) {
    throw new RangeError(`Unsupported flight scope: ${String(input.scope)}`);
  }
  if (!isValidNoticeForIncident(input.incident, input.notice)) {
    throw new RangeError(
      `Notice option "${String(input.notice)}" is not valid for incident "${input.incident}".`,
    );
  }
  if (
    input.blockTimeHours !== undefined &&
    (!Number.isFinite(input.blockTimeHours) ||
      input.blockTimeHours <= 0 ||
      input.blockTimeHours > 24)
  ) {
    throw new RangeError("Block time hours must be a finite number between 0 and 24.");
  }
  if (
    input.distanceKm !== undefined &&
    (!Number.isFinite(input.distanceKm) || input.distanceKm <= 0 || input.distanceKm > 25000)
  ) {
    throw new RangeError("Distance in km must be a finite number between 0 and 25,000.");
  }
}

export function parseFlightQueryParams(params: URLSearchParams): FlightQueryParseResult {
  let hadInvalidParams = false;

  const rawIncident = params.get("incident");
  let incident: FlightIncident = DEFAULT_FLIGHT_INPUT.incident;
  if (rawIncident !== null) {
    if (VALID_INCIDENTS.has(rawIncident as FlightIncident)) {
      incident = rawIncident as FlightIncident;
    } else {
      hadInvalidParams = true;
    }
  }

  const rawScope = params.get("scope");
  let scope: FlightScope = DEFAULT_FLIGHT_INPUT.scope;
  if (rawScope !== null) {
    if (VALID_SCOPES.has(rawScope as FlightScope)) {
      scope = rawScope as FlightScope;
    } else {
      hadInvalidParams = true;
    }
  }

  const rawNotice = params.get("notice");
  let notice: NoticeWindow = getDefaultNoticeForIncident(incident);
  if (rawNotice !== null) {
    if (isValidNoticeForIncident(incident, rawNotice)) {
      notice = rawNotice as NoticeWindow;
    } else {
      hadInvalidParams = true;
    }
  }

  const rawBlockTime = params.get("blockTime");
  let blockTimeHours = DEFAULT_FLIGHT_INPUT.blockTimeHours;
  if (rawBlockTime !== null) {
    const parsed = Number(rawBlockTime);
    if (Number.isFinite(parsed) && parsed >= 0.5 && parsed <= 24) {
      blockTimeHours = parsed;
    } else {
      hadInvalidParams = true;
    }
  }

  const rawDistance = params.get("distanceKm");
  let distanceKm = DEFAULT_FLIGHT_INPUT.distanceKm;
  if (rawDistance !== null) {
    const parsed = Number(rawDistance);
    if (Number.isFinite(parsed) && parsed >= 100 && parsed <= 25000) {
      distanceKm = parsed;
    } else {
      hadInvalidParams = true;
    }
  }

  const rawExtraordinary = params.get("extraordinary");
  let extraordinaryCircumstance = DEFAULT_FLIGHT_INPUT.extraordinaryCircumstance;
  if (rawExtraordinary !== null) {
    if (rawExtraordinary === "true" || rawExtraordinary === "false") {
      extraordinaryCircumstance = rawExtraordinary === "true";
    } else {
      hadInvalidParams = true;
    }
  }

  const rawContact = params.get("contactProvided");
  let contactDetailsProvided = DEFAULT_FLIGHT_INPUT.contactDetailsProvided;
  if (rawContact !== null) {
    if (rawContact === "true" || rawContact === "false") {
      contactDetailsProvided = rawContact === "true";
    } else {
      hadInvalidParams = true;
    }
  }

  return {
    input: {
      incident,
      scope,
      notice,
      blockTimeHours,
      distanceKm,
      extraordinaryCircumstance,
      contactDetailsProvided,
    },
    hadInvalidParams,
  };
}

export function serializeFlightQueryParams(input: Required<FlightRuleInput>): URLSearchParams {
  const params = new URLSearchParams();
  params.set("incident", input.incident);
  params.set("scope", input.scope);
  params.set("notice", input.notice);

  if (input.incident === "cancellation" || input.incident === "delay") {
    params.set("blockTime", String(input.blockTimeHours));
    if (input.extraordinaryCircumstance) {
      params.set("extraordinary", "true");
    }
    if (input.incident === "cancellation" && !input.contactDetailsProvided) {
      params.set("contactProvided", "false");
    }
  }

  if (input.incident === "downgrade" && input.scope === "international") {
    params.set("distanceKm", String(input.distanceKm));
  }

  return params;
}

/**
 * Deterministic passenger-rights evaluator derived from fetched DGCA CAR PDFs
 * (Section 3, Series M, Part IV Rev. 4 & Part II Ticket Refunds) plus AirSewa escalation guidance.
 * Unverified international baggage caps and mixed-header Part II amendments explicitly surface
 * "needs_verification" or "unknown" instead of asserting unverified limits.
 */
export function evaluateFlightRights(input: FlightRuleInput): FlightRuleResult {
  validateFlightRuleInput(input);

  const {
    incident,
    scope,
    notice,
    blockTimeHours = DEFAULT_FLIGHT_INPUT.blockTimeHours,
    distanceKm = DEFAULT_FLIGHT_INPUT.distanceKm,
    extraordinaryCircumstance = false,
    contactDetailsProvided = true,
  } = input;

  const m4Source = FLIGHT_OFFICIAL_SOURCES.dgca_m4;
  const m2Source = FLIGHT_OFFICIAL_SOURCES.dgca_m2;
  const montrealSource = FLIGHT_OFFICIAL_SOURCES.montreal_convention;
  const sansadBaggageSource = FLIGHT_OFFICIAL_SOURCES.sansad_baggage_2026;

  const scopeNotes: readonly string[] =
    scope === "international"
      ? [
          "Foreign carriers operating to/from India may apply country-of-origin rules or DGCA CAR rates (Para 3.6.1 / 3(k)).",
        ]
      : [];

  /* -------------------------- DENIED BOARDING -------------------------- */
  if (incident === "denied_boarding") {
    if (notice === "alt_within_1h") {
      return {
        title: "Denied boarding — alternate flight within 1 hour",
        entitlement: "Alternate flight arranged within 1 hour of original scheduled departure.",
        compensationRule: "No financial compensation required under Para 3.2.2.",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.2.2",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Airline must ask for volunteers first where practical before involuntary denial (Para 3.2.1).",
          "Inapplicable if boarding was denied due to health, safety, security, or inadequate travel documents (Para 2.6).",
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Confirmed reservation on the flight and checked in before the published reporting cut-off.",
        ],
      };
    }

    if (notice === "alt_1h_to_24h") {
      return {
        title: "Denied boarding — alternate flight within 24 hours",
        entitlement:
          "Alternate flight departing within 24 hours plus cash/bank-transfer compensation (travel vouchers require signed passenger consent).",
        compensationRule:
          "200% of booked one-way basic fare + airline fuel charge, capped at INR 10,000.",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.2.2(a) & 3.7.1",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Connecting flights on the same ticket delayed ≥ 3 hours at final destination due to first-leg denial also qualify (Para 3.2.3).",
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Confirmed reservation and timely check-in before counter closure.",
          "Waiting meals/refreshments should be provided as applicable (Para 3.8.1(a)).",
        ],
      };
    }

    if (notice === "alt_gt_24h") {
      return {
        title: "Denied boarding — alternate flight after 24 hours",
        entitlement:
          "Alternate flight departing more than 24 hours later plus financial compensation.",
        compensationRule:
          "400% of booked one-way basic fare + airline fuel charge, capped at INR 20,000.",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.2.2(b) & 3.7.1",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Applies only to involuntary denied boarding despite valid documents and timely check-in (Para 2.6).",
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Compensation is paid in cash or bank transfer unless the passenger gives signed consent for vouchers (Para 3.7.1).",
        ],
      };
    }

    return {
      title: "Denied boarding — passenger declines alternate flight",
      entitlement: "Full refund of ticket value plus involuntary denied boarding compensation.",
      compensationRule:
        "Full refund + 400% of booked one-way basic fare + airline fuel charge, capped at INR 20,000.",
      citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.2.2(c) & 3.7.1",
      sourceId: "dgca_m4",
      sourceUrl: m4Source.sourceUrl,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: [
        "Does not apply if boarding was refused for safety, security, health, or missing visa/passport documents (Para 2.6).",
        ...scopeNotes,
      ],
      eligibilityNotes: [
        "Passenger must hold a confirmed ticket and report within the carrier's check-in deadline.",
      ],
    };
  }

  /* --------------------------- CANCELLATION ---------------------------- */
  if (incident === "cancellation") {
    if (notice === "gt_2w" || notice === "24h_to_2w") {
      const windowTitle =
        notice === "gt_2w"
          ? "Cancellation — informed at least 2 weeks ahead"
          : "Cancellation — informed 24 hours to 2 weeks ahead";
      return {
        title: windowTitle,
        entitlement: "Choice of alternate flight or full ticket refund, as acceptable to you.",
        compensationRule: "No additional cash compensation required under Para 3.3.1.",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.3.1",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "For notice between 24 hours and 2 weeks, offered alternate flight should depart within a reasonable window relative to original schedule.",
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Refund timing follows DGCA CAR Section 3, Series M, Part II (Para 3.3.5).",
        ],
      };
    }

    if (extraordinaryCircumstance) {
      return {
        title: "Cancellation — extraordinary circumstance / force majeure",
        entitlement:
          "Alternate flight or refund in accordance with DGCA CAR Section 3, Series M, Part II.",
        compensationRule:
          "No additional cash compensation payable for events beyond airline control (ATC, weather, political instability, security, strikes — Para 1.4, 1.5, 3.3.4).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 1.4, 1.5 & 3.3.4",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Ask the airline for written reason documentation so force-majeure applicability is recorded.",
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Refund rights still remain governed by CAR Section 3, Series M, Part II even when cash compensation is exempted.",
        ],
      };
    }

    if (!contactDetailsProvided) {
      return {
        title: "Cancellation — contact details not provided at booking",
        entitlement:
          "Refund or alternate travel arrangement plus meals and refreshments while waiting at the airport.",
        compensationRule:
          "No additional financial compensation payable if phone/email contact details were omitted at booking (Para 3.3.3).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.3.3",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [...scopeNotes],
        eligibilityNotes: [
          "Airlines are still required to provide refund/re-routing and waiting meals if you report at the airport (Para 3.3.3 / 3.8.1(a)).",
        ],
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
        "Alternate flight or full refund, plus meals/refreshments if already reported at the airport (Para 3.8.1(a)).",
      compensationRule: tier,
      citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.3.2",
      sourceId: "dgca_m4",
      sourceUrl: m4Source.sourceUrl,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: [
        "Excludes extraordinary circumstances beyond airline control (Para 3.3.4) or missing booking contact details (Para 3.3.3).",
        ...scopeNotes,
      ],
      eligibilityNotes: [
        "Refund timing follows DGCA CAR Section 3, Series M, Part II (Para 3.3.5).",
      ],
    };
  }

  /* ------------------------------ DELAYS ------------------------------- */
  if (incident === "delay") {
    if (extraordinaryCircumstance) {
      return {
        title: "Delay — extraordinary circumstance / force majeure",
        entitlement:
          "Monitor airline announcements; Para 3.8 free meals and hotel facilities are exempted for extraordinary causes.",
        compensationRule:
          "No obligation for Para 3.8 free facilities when caused by ATC, weather, security, or force majeure (Para 3.4.4).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 1.4, 1.5 & 3.4.4",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Burden of proof on when the passenger was informed lies with the airline (Para 3.4.5).",
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Check your ticket/travel insurance wording if overnight accommodation is needed during severe weather/ATC disruptions.",
        ],
      };
    }

    if (notice === "delay_gt_24h" || notice === "delay_gt_6h_night") {
      return {
        title:
          notice === "delay_gt_24h"
            ? "Delay over 24 hours"
            : "Delay over 6 hours (scheduled departure 20:00–03:00)",
        entitlement:
          "Free hotel accommodation including transfers (Para 3.8.1(b)), plus meals and refreshments for wait time.",
        compensationRule:
          "Care and overnight accommodation obligation (no separate flat cash delay formula in CAR Part IV).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.4.3 & 3.8.1(b)",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Extraordinary circumstances exempt mandatory Para 3.8 facilities (Para 3.4.4).",
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Applies to passengers who have checked in on time and whose delay crosses the threshold.",
        ],
      };
    }

    if (notice === "delay_gt_6h" && scope === "domestic") {
      return {
        title: "Domestic flight delay over 6 hours",
        entitlement:
          "Option of either an alternate flight within 6 hours OR a full refund of ticket, plus waiting meals and refreshments.",
        compensationRule: "Alternate flight / full refund option (Para 3.4.2 & 3.8.1(a)).",
        citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.4.2 & 3.8.1(a)",
        sourceId: "dgca_m4",
        sourceUrl: m4Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Applies to delays from published STD or revised departure communicated > 24 hours earlier.",
          "Para 3.4.2's 6-hour alternate/refund rule specifically covers domestic flights; international delays rely on airline policy, meals (Para 3.4.1), and overnight care (Para 3.4.3).",
        ],
        eligibilityNotes: [
          "Request the refund vs alternate flight election in writing before accepting vouchers.",
        ],
      };
    }

    const mealThreshold =
      blockTimeHours <= 2.5 ? "2 hours" : blockTimeHours <= 5 ? "3 hours" : "4 hours";
    return {
      title: `Flight delay — meals & refreshments (${mealThreshold} threshold)`,
      entitlement: `Free meals and refreshments in relation to waiting time once expected delay reaches ${mealThreshold} or more.`,
      compensationRule:
        "Thresholds by block time: ≤ 2.5h → 2h delay; > 2.5–5h → 3h delay; > 5h → 4h delay (Para 3.4.1).",
      citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.4.1 & 3.8.1(a)",
      sourceId: "dgca_m4",
      sourceUrl: m4Source.sourceUrl,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: [
        "Persons with reduced mobility must receive particular attention (Para 3.8.2).",
        "Extraordinary circumstances beyond airline control exempt Para 3.8 facilities (Para 3.4.4).",
        ...scopeNotes,
      ],
      eligibilityNotes: [
        "For daytime international delays beyond 6 hours, check Para 3.4.1 meal tiers and overnight Para 3.4.3 accommodation.",
      ],
    };
  }

  /* ----------------------------- DOWNGRADE ----------------------------- */
  if (incident === "downgrade") {
    let pct = 75;
    let label = "Domestic sector: 75% of ticket cost including taxes.";
    if (scope === "international") {
      if (distanceKm <= 1500) {
        pct = 30;
        label = "International ≤ 1,500 km: 30% of ticket cost including taxes.";
      } else if (distanceKm <= 3500) {
        pct = 50;
        label = "International > 1,500 km to 3,500 km: 50% of ticket cost including taxes.";
      } else {
        pct = 75;
        label = "International > 3,500 km: 75% of ticket cost including taxes.";
      }
    }
    return {
      title: `Involuntary downgrade — ${pct}% reimbursement`,
      entitlement: `Reimbursement of ${pct}% of ticket cost (including taxes) for carriage in a class lower than purchased.`,
      compensationRule: label,
      citation: "DGCA CAR Section 3, Series M, Part IV, Para 3.5.1",
      sourceId: "dgca_m4",
      sourceUrl: m4Source.sourceUrl,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: [...scopeNotes],
      eligibilityNotes: [
        "Keep both the original fare receipt/itinerary showing purchased cabin class and the downgraded boarding pass.",
      ],
    };
  }

  /* ------------------------------ REFUNDS ------------------------------ */
  if (incident === "refund") {
    const headerNote =
      "Source audit note: DGCA Part II PDF carries mixed header dates (22 May 2008 on p.1 vs Feb 2019 on p.2-3); confirm the active airline circular on DGCA if disputed.";

    if (notice === "lookin_48h") {
      return {
        title: "48-hour look-in option (needs verification)",
        entitlement:
          "Stated clause covers cancellation or amendment within 48 hours of booking without additional penalty (prevailing fare difference still applies for amendments), subject to strict direct-booking and departure cut-off conditions.",
        compensationRule:
          "Needs verification: Excluded when departure is < 5 days (domestic) or < 15 days (international) from booking date, and limited to direct airline website bookings.",
        citation:
          "DGCA CAR Section 3, Series M, Part II, Para 3(e) — applicability & revision require verification",
        sourceId: "dgca_m2",
        sourceUrl: m2Source.sourceUrl,
        status: "needs_verification",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Does NOT apply to travel agent / OTA bookings or tickets departing within < 5 days (domestic) or < 15 days (international).",
          "After 48 hours, normal airline cancellation/change penalties apply.",
          headerNote,
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Always confirm before cancelling that statutory taxes + UDF/ADF/PSF are itemized for refund even on non-refundable fares (Para 3(d)).",
          "Check your airline's published look-in / 48-hour manage-booking terms alongside the official DGCA PDF before assuming INR 0 penalty.",
        ],
      };
    }

    if (notice === "name_error_24h") {
      return {
        title: "Same-person name correction within 24 hours (needs verification)",
        entitlement:
          "Stated clause covers spelling/name correction for the same passenger without extra charge if reported within 24 hours of direct airline-website booking.",
        compensationRule:
          "Needs verification: INR 0 correction charge stated under Para 3(l) for direct airline website bookings only; third-party/OTA bookings and name transfers to another person are excluded.",
        citation:
          "DGCA CAR Section 3, Series M, Part II, Para 3(l) — direct-booking & revision require verification",
        sourceId: "dgca_m2",
        sourceUrl: m2Source.sourceUrl,
        status: "needs_verification",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Limited strictly to spelling/typographical errors for the same traveller — not transferable to another individual.",
          "Bookings made through online travel portals or agents follow agency support channels and potential service fees.",
          headerNote,
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Submit passport/ID spelling proof within 24 hours of booking and obtain written confirmation of PNR update.",
        ],
      };
    }

    if (notice === "cash_refund") {
      return {
        title: "Cash ticket refund",
        entitlement:
          "Refund made immediately at the airline office where the ticket was purchased.",
        compensationRule:
          "No extra refund-processing fee (Para 3(j)). Cancellation fee cannot exceed basic fare + fuel surcharge (Para 3(i)).",
        citation: "DGCA CAR Section 3, Series M, Part II, Para 3(b), 3(d), 3(i) & 3(j)",
        sourceId: "dgca_m2",
        sourceUrl: m2Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Holding amount in a credit shell is strictly the passenger's choice, never the default (Para 3(f)).",
          "Statutory taxes + UDF/ADF/PSF remain refundable even on non-refundable or no-show fares (Para 3(d)).",
          headerNote,
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Carry original payment receipt and photo ID when requesting an immediate counter cash refund.",
        ],
      };
    }

    if (notice === "agent_refund") {
      return {
        title: "Travel agent / OTA portal ticket refund",
        entitlement:
          "Primary refund onus lies on the airline; refund process must be completed within 21 working days.",
        compensationRule:
          "All statutory taxes + UDF/ADF/PSF must be refunded even on promotional/non-refundable fares (Para 3(d)).",
        citation: "DGCA CAR Section 3, Series M, Part II, Para 3(c) & 3(d)",
        sourceId: "dgca_m2",
        sourceUrl: m2Source.sourceUrl,
        status: "verified_official",
        evidenceToKeep: COMMON_EVIDENCE,
        complaintSteps: COMMON_STEPS,
        exceptions: [
          "Fully disclosed agent convenience/service fees are outside the Para 3(i) cancellation cap.",
          "Credit shell may not be forced without passenger consent (Para 3(f)).",
          headerNote,
          ...scopeNotes,
        ],
        eligibilityNotes: [
          "Keep screenshots of the agent portal cancellation summary and any airline direct refund ARN/tracking ID.",
        ],
      };
    }

    return {
      title: "Credit card ticket refund",
      entitlement: "Refund credited back to the cardholder account within 7 days of cancellation.",
      compensationRule:
        "All statutory taxes + UDF/ADF/PSF refundable even on non-refundable or no-show fares (Para 3(d)). Zero refund-processing fee (Para 3(j)).",
      citation: "DGCA CAR Section 3, Series M, Part II, Para 3(a), 3(d), 3(f) & 3(j)",
      sourceId: "dgca_m2",
      sourceUrl: m2Source.sourceUrl,
      status: "verified_official",
      evidenceToKeep: COMMON_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: [
        "Airlines cannot compel a credit shell unless explicitly chosen by the passenger (Para 3(f)).",
        headerNote,
        ...scopeNotes,
      ],
      eligibilityNotes: [
        "Allow card-issuer statement posting time after the 7-day airline initiation window; track via ARN if delayed.",
      ],
    };
  }

  /* ------------------------------ BAGGAGE ------------------------------ */
  if (scope === "international") {
    return {
      title: "International baggage loss, damage, or delay",
      entitlement:
        "Report immediately at the arrivals baggage desk and obtain a Property Irregularity Report (PIR) before leaving the baggage hall.",
      compensationRule:
        "Up to 1,519 SDR per passenger for destruction, loss, damage, or delay of baggage (Montreal Convention 1999, Article 22(2), effective 28 Dec 2024). Passenger delay cap is 6,303 SDR (Article 22(1)). Actual INR value fluctuates with IMF SDR exchange rates.",
      citation:
        "Montreal Convention 1999, Article 22(2) — 2024 review (verified via Canadian Transportation Agency)",
      sourceId: "montreal_convention",
      sourceUrl: montrealSource.sourceUrl,
      status: "verified_official",
      evidenceToKeep: BAGGAGE_EVIDENCE,
      complaintSteps: COMMON_STEPS,
      exceptions: [
        "Written claim deadlines under international carriage rules are short — file the PIR before exiting customs/arrivals and send written notice immediately.",
        "Do not pack valuables, cash, medication, passports, or lithium batteries in checked luggage.",
        "Applies to Montreal Convention routes; check your airline's Conditions of Carriage for route-specific applicability and special declarations.",
      ],
      eligibilityNotes: [
        ...scopeNotes,
        "1,519 SDR is a statutory ceiling (not an automatic flat payout) — keep receipts to substantiate loss or reasonable interim expenses.",
        "Regulatory-lag note: India's Lok Sabha Unstarred Q. No. 3446 (12 March 2026) still quoted the earlier 1,131 SDR international baggage cap (19 SDR/kg cargo). Confirm the active treaty ceiling applied to your route with your carrier.",
      ],
    };
  }

  return {
    title: "Domestic baggage loss, damage, or delay",
    entitlement:
      "Report immediately at the airline arrivals baggage counter and secure a Property Irregularity Report (PIR) before leaving the terminal.",
    compensationRule:
      "Up to Rs. 20,000 per passenger for loss, delay, or damage to baggage on domestic carriage (cargo cap: Rs. 350/kg), as confirmed by the Ministry of Civil Aviation in Lok Sabha Unstarred Q. No. 3446 (12 March 2026).",
    citation:
      "Lok Sabha Unstarred Q. No. 3446 (12 March 2026) — Ministry of Civil Aviation reply (Carriage by Air Act limits)",
    sourceId: "sansad_baggage_2026",
    sourceUrl: sansadBaggageSource.sourceUrl,
    status: "verified_official",
    evidenceToKeep: BAGGAGE_EVIDENCE,
    complaintSteps: COMMON_STEPS,
    exceptions: [
      "Lithium power banks/spare batteries belong in cabin carry-on baggage only.",
      "Electronics, jewellery, keys, cash, and essential medicines are normally excluded from checked-baggage carrier liability.",
    ],
    eligibilityNotes: [
      "Rs. 20,000 is a statutory ceiling (not an automatic flat payout) — keep purchase receipts and your PIR to substantiate loss or interim expenses.",
      "Check your airline's domestic Conditions of Carriage and escalate delayed settlements on AirSewa.",
    ],
  };
}
