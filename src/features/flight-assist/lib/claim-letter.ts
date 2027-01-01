import type { FlightRuleResult } from "../types";

export interface ClaimLetterDraftInput {
  passengerName: string;
  airlineName: string;
  flightNumber: string;
  pnr: string;
  travelDate: string;
  route: string;
  pirOrRef?: string;
  extraNotes?: string;
}

export interface ClaimLetterOutput {
  subject: string;
  body: string;
}

function clean(value: string | undefined, fallback: string): string {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

/**
 * Generates a deterministic, ready-to-send complaint draft for an airline's
 * Nodal Officer or the Government of India AirSewa portal. Never invents fees
 * or legal entitlements — strictly cites the matched FlightRuleResult.
 */
export function buildAirlineClaimLetter(
  result: FlightRuleResult,
  details: ClaimLetterDraftInput,
  checkedEvidence: readonly string[],
): ClaimLetterOutput {
  const passenger = clean(details.passengerName, "[Your Full Name]");
  const airline = clean(details.airlineName, "[Airline Name]");
  const flightNo = clean(details.flightNumber, "[Flight Number]");
  const pnr = clean(details.pnr, "[PNR / Booking Ref]");
  const date = clean(details.travelDate, "[Travel Date]");
  const route = clean(details.route, "[Origin → Destination]");
  const pirLine = details.pirOrRef?.trim()
    ? `PIR / Desk Reference: ${details.pirOrRef.trim()}\n`
    : "";
  const extraLine = details.extraNotes?.trim()
    ? `\nAdditional details:\n${details.extraNotes.trim()}\n`
    : "";

  const subject = `Formal Grievance: ${result.title} — Flight ${flightNo} | PNR ${pnr} (${date})`;

  const evidenceLines =
    checkedEvidence.length > 0
      ? checkedEvidence.map((item) => `- ${item}`)
      : result.evidenceToKeep.map((item) => `- ${item} (attach copy)`);

  const body = [
    `To: Nodal Officer / Customer Relations, ${airline}`,
    `Subject: ${subject}`,
    "",
    "Dear Sir/Madam,",
    "",
    `I am writing to submit a formal grievance regarding the following flight disruption / claim:`,
    "",
    `Passenger Name: ${passenger}`,
    `Airline / Flight: ${airline} — ${flightNo}`,
    `Route: ${route}`,
    `Scheduled Travel Date: ${date}`,
    `PNR / Booking Reference: ${pnr}`,
    `${pirLine}Issue Category: ${result.title}`,
    "",
    "Applicable Reference Rule:",
    `${result.citation}`,
    `Entitlement Summary: ${result.entitlement}`,
    `Statutory / Policy Reference: ${result.compensationRule}`,
    `Official Source: ${result.sourceUrl}`,
    extraLine,
    "Supporting Documents Available / Attached:",
    ...evidenceLines,
    "",
    "Requested Resolution:",
    "Please review this case promptly and confirm the applicable refund, reimbursement, or compensation in writing along with my unique complaint tracking number. If unresolved, I will escalate this matter via the Ministry of Civil Aviation AirSewa portal (https://airsewa.gov.in/).",
    "",
    "Note: This draft is a reference template based on public rules — verify all figures and policy conditions before sending.",
    "",
    "Sincerely,",
    passenger,
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");

  return { subject, body };
}
