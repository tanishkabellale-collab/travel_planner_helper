export type PhraseLanguageCode = "hi" | "ja" | "es" | "fr";

export type PhraseCategorySlug =
  | "greetings"
  | "food"
  | "transport"
  | "accommodation"
  | "shopping"
  | "directions"
  | "medical"
  | "emergency"
  | "general";

export type PhraseSeverity = "normal" | "important" | "critical";

export type PhraseEmergencyType =
  | "medical"
  | "accident"
  | "lost_passport"
  | "police"
  | "lost_belongings"
  | "emergency_accommodation";

export type PhraseReviewStatus = "unverified" | "pending_review" | "reviewed" | "needs_revision";

export interface PhraseLanguage {
  code: PhraseLanguageCode;
  name: string;
  nativeName: string;
  speechLang: string;
  direction: "ltr" | "rtl";
  regionNote: string;
  popularDestinations: readonly string[];
  sortOrder: number;
}

export interface PhraseCategoryMeta {
  slug: PhraseCategorySlug;
  name: string;
  description: string;
}

export interface PhraseItem {
  id: string;
  category: PhraseCategorySlug;
  englishText: string;
  contextTags: readonly string[];
  severity: PhraseSeverity;
  emergencyType: PhraseEmergencyType | null;
  isAllergyRelated: boolean;
  formality: "casual" | "neutral" | "polite";
  notes: string;
}

export interface PhraseTranslation {
  phraseId: string;
  languageCode: PhraseLanguageCode;
  translatedText: string;
  transliteration: string;
  usageNote: string;
  translationSource: "curated_seed";
  reviewStatus: PhraseReviewStatus;
}

export interface CombinedPhraseEntry {
  phrase: PhraseItem;
  translation: PhraseTranslation;
}
