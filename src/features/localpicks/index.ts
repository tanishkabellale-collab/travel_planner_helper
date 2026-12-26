import type { FeatureDefinition } from "@/types";

export const localPicksFeature: FeatureDefinition = {
  slug: "localpicks",
  number: 6,
  name: "LocalPicks",
  shortLabel: "LocalPicks",
  description:
    "Explore small-group local experiences, workshops, and off-peak community spots with transparent deterministic ranking.",
  plannedRoute: "/features/localpicks",
  status: "active",
  capabilities: [
    "6-factor heuristic ranking",
    "Sensitive area privacy shield",
    "Crowd logs, saves & host submissions",
  ],
};

export type { LocalPickStub } from "./types";
