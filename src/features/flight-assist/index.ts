import type { FeatureDefinition } from "@/types";

export const flightAssistFeature: FeatureDefinition = {
  slug: "flight-assist",
  number: 15,
  name: "Flight & Baggage Assist",
  shortLabel: "Flight Assist",
  description:
    "Check DGCA disruption rights, evidence checklists, refund applicability notes, and AirSewa escalation steps.",
  plannedRoute: "/features/flight-assist",
  status: "active",
  capabilities: [
    "6 disruption & baggage workflows",
    "Official DGCA CAR citation & freshness tracking",
    "Needs-verification & AirSewa escalation safety notices",
  ],
};

export {
  AIRSEWA_PORTAL_URL,
  FLIGHT_OFFICIAL_SOURCES,
  FLIGHT_RULES_STALE_DAYS,
} from "./data/flights-official-data";
export { formatCheckedDate, isRecordStale } from "./lib/flight-freshness";
export {
  DEFAULT_FLIGHT_INPUT,
  evaluateFlightRights,
  getDefaultNoticeForIncident,
  INCIDENT_OPTIONS,
  isValidNoticeForIncident,
  NOTICE_OPTIONS,
  parseFlightQueryParams,
  serializeFlightQueryParams,
  validateFlightRuleInput,
} from "./lib/flight-rules";
export * from "./types";
