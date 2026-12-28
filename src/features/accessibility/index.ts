import type { FeatureDefinition } from "@/types";

export const accessibilityFeature: FeatureDefinition = {
  slug: "accessibility",
  number: 16,
  name: "Accessibility Finder",
  shortLabel: "Accessibility",
  description:
    "Mobility, vision, hearing, and sensory accessibility criteria with explicit verification status badges.",
  plannedRoute: "/features/accessibility",
  status: "active",
  capabilities: [
    "17 structured accessibility filters across mobility, vision, hearing, and sensory needs",
    "Explicit separation of feature availability from report verification status",
    "Honest prototype demo disclosures (never claims unverified access)",
  ],
};
