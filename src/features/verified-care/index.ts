import type { FeatureDefinition } from "@/types";

export const verifiedCareFeature: FeatureDefinition = {
  slug: "verified-care",
  number: 4,
  name: "VerifiedCareFinder",
  shortLabel: "VerifiedCare",
  description:
    "Find nearby clinics, pharmacies, and urgent care facilities with clear verification provenance.",
  plannedRoute: "/features/verified-care",
  status: "planned",
  capabilities: ["Clinic & pharmacy search", "Language & hours metadata", "Verified source badges"],
};

export type { CareFacilityStub } from "./types";
