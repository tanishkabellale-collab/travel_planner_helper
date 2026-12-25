import type { FeatureDefinition } from "@/types";

export const menuLensFeature: FeatureDefinition = {
  slug: "menulens",
  number: 5,
  name: "MenuLens",
  shortLabel: "MenuLens",
  description:
    "Translate dishes, surface dietary or allergen flags, and inspect local food explanations.",
  plannedRoute: "/features/menulens",
  status: "planned",
  capabilities: ["Dish & menu breakdown", "Dietary/allergen cues", "Confidence provenance"],
};

export type { MenuAnalysisStub } from "./types";
