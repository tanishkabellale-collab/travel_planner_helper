import type { FeatureDefinition } from "@/types";

export const menuLensFeature: FeatureDefinition = {
  slug: "menulens",
  number: 5,
  name: "MenuLens",
  shortLabel: "MenuLens",
  description:
    "Translate dishes, surface dietary or allergen flags, and inspect local food explanations.",
  plannedRoute: "/features/menulens",
  status: "active",
  capabilities: [
    "Demo menus & consent OCR",
    "Deterministic allergen cues",
    "Trilingual staff questions",
  ],
};

export type { MenuAnalysisStub } from "./types";
