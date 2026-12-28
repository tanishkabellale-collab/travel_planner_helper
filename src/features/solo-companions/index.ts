import type { FeatureDefinition } from "@/types";

export const soloCompanionsFeature: FeatureDefinition = {
  slug: "solo-companions",
  number: 18,
  name: "Solo Traveler Companions",
  shortLabel: "Solo Safety",
  description:
    "Age-aware safety gate for opt-in adult companion discovery with strict minor protection and safe alternatives.",
  plannedRoute: "/features/solo-companions",
  status: "active",
  capabilities: [
    "Blocks accounts under 18 from stranger discovery and messaging",
    "Requires moderator-verified age assurance (self-declared age insufficient)",
    "Real-world meetups remain disabled pending moderation backend",
    "Surfaces safe alternatives for private trip planning",
  ],
};
