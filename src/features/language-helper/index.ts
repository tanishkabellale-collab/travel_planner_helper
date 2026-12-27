import type { FeatureDefinition } from "@/types";

export const languageHelperFeature: FeatureDefinition = {
  slug: "language-helper",
  number: 9,
  name: "Language & Phrase Helper",
  shortLabel: "Phrasebook",
  description:
    "Essential travel, dietary, medical, and emergency phrases with pronunciation, Show-Local cards, and native-review indicators.",
  plannedRoute: "/features/language-helper",
  status: "active",
  capabilities: [
    "27 canonical travel phrases across 9 categories and 6 emergency scenarios",
    "4 starter languages (Hindi, Japanese, Spanish, French) with transliteration",
    "Fullscreen Show-Local card and browser speech synthesis fallback",
    "Explicit Needs verification badges on all unreviewed starter translations",
    "Client-side Favorites saved locally for offline access",
  ],
};
