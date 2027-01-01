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
