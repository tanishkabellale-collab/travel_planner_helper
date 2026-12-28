import type { FeatureDefinition } from "@/types";

export const localTransportFeature: FeatureDefinition = {
  slug: "local-transport",
  number: 19,
  name: "Local Transport & Navigation",
  shortLabel: "Local Transport",
  description:
    "Accessible local transit route planner across 8 transport modes with explicit live vs. demo/schedule provenance.",
  plannedRoute: "/features/local-transport",
  status: "active",
  capabilities: [
    "Supports bus, metro, train, ferry, auto-rickshaw, taxi, airport transfer, and walking",
    "Wheelchair/accessible-route filter and origin/destination search",
    "Explicit provenance distinguishing live feeds, published schedules, estimates, and demo data",
  ],
};
