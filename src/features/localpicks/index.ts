import type { FeatureDefinition } from "@/types";

export const localPicksFeature: FeatureDefinition = {
  slug: "localpicks",
  number: 6,
  name: "LocalPicks",
  shortLabel: "LocalPicks",
  description:
    "Curated neighborhood spots, transit tips, and authentic recommendations separated by source trust.",
  plannedRoute: "/features/localpicks",
  status: "planned",
  capabilities: ["Neighborhood discovery", "Category & time filters", "Trust-tagged picks"],
};

export type { LocalPickStub } from "./types";
