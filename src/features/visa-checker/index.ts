import type { FeatureDefinition } from "@/types";

export const visaCheckerFeature: FeatureDefinition = {
  slug: "visa-checker",
  number: 14,
  name: "Visa & Entry Requirements",
  shortLabel: "Visa & Entry",
  description:
    "Check official MEA outbound visa notes, MHA India e-Visa fee schedules, and selected state ILP links.",
  plannedRoute: "/features/visa-checker",
  status: "active",
  capabilities: [
    "MEA outbound 122-destination index",
    "MHA India e-Visa 172-nationality fee schedules",
    "Selected ILP state links & 30d freshness badges",
  ],
};

export {
  CURATED_VISAS,
  INDIA_EVISA_FEES,
  INDIA_EVISA_PORTAL_URL,
  INDIA_VISA_PORTAL_URL,
  MEA_OUTBOUND,
  MEA_VISA_FACILITY_URL,
  VISA_RULES_STALE_DAYS,
} from "./data/visas-official-data";
export { formatVisaCheckedDate, isVisaRecordStale } from "./lib/visa-freshness";
export {
  DEFAULT_VISA_QUERY,
  decodeHtmlEntities,
  getCountryOptionsForMode,
  getDefaultCountryForMode,
  lookupVisaChecklist,
  MODE_OPTIONS,
  PURPOSE_OPTIONS,
  parseVisaQueryParams,
  serializeVisaQueryParams,
  validateVisaQueryInput,
} from "./lib/visa-lookup";
export * from "./types";
