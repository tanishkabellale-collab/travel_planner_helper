import type { FeatureDefinition } from "@/types";

export const travelInsuranceFeature: FeatureDefinition = {
  slug: "travel-insurance",
  number: 17,
  name: "Travel Insurance",
  shortLabel: "Insurance",
  description:
    "Factual comparison of official Indian travel policy wordings (UINs), exclusions, claim steps, and IRDAI Bima Bharosa portal links.",
  plannedRoute: "/features/travel-insurance",
  status: "active",
  capabilities: [
    "Official UIN policy wording comparison",
    "Pre-existing & exclusion clause reference",
    "Interactive claim & IRDAI escalation checklist",
  ],
};

export { INSURANCE_OFFICIAL, INSURANCE_RULES_STALE_DAYS } from "./data/insurance-official-data";
export {
  formatInsuranceCheckedDate,
  isInsuranceRecordStale,
} from "./lib/insurance-freshness";
export * from "./types";
