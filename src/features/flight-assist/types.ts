export type OfficialSourceStatus = "verified_official" | "needs_verification" | "unknown";

export type FlightSourceKey =
  | "dgca_m4"
  | "dgca_m2"
  | "airsewa"
  | "montreal_convention"
  | "sansad_baggage_2026";

export interface FlightSourceRecord {
  id: FlightSourceKey;
  citation: string;
  sourceUrl: string;
  publisher: string;
  licence: string;
  publishedDate: string | null;
  effectiveDate?: string;
  fetchedAt: string | null;
  status: OfficialSourceStatus;
  note?: string;
}

export type FlightIncident =
  "denied_boarding" | "cancellation" | "delay" | "downgrade" | "refund" | "baggage";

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
  sourceId: FlightSourceKey;
  sourceUrl: string;
  status: OfficialSourceStatus;
  evidenceToKeep: readonly string[];
  complaintSteps: readonly string[];
  exceptions: readonly string[];
  eligibilityNotes: readonly string[];
}

export interface FlightQueryParseResult {
  input: Required<FlightRuleInput>;
  hadInvalidParams: boolean;
}
