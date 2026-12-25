import type { FeatureDefinition } from "@/types";

export const verifiedCareFeature: FeatureDefinition = {
  slug: "verified-care",
  number: 4,
  name: "VerifiedCareFinder",
  shortLabel: "VerifiedCare",
  description:
    "Find nearby clinics, pharmacies, and urgent care facilities with clear verification provenance.",
  plannedRoute: "/features/verified-care",
  status: "active",
  capabilities: [
    "Specialty & budget search",
    "Simulated credential evidence",
    "Itemized fee comparison",
  ],
};

export type { CareFacilityStub } from "./types";
