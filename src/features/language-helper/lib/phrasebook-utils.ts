import { PHRASEBOOK_PHRASES, PHRASEBOOK_TRANSLATIONS } from "../data/phrasebook-seed";
import type {
  CombinedPhraseEntry,
  PhraseCategorySlug,
  PhraseLanguageCode,
  PhraseReviewStatus,
} from "../types";

export interface PhraseFilterOptions {
  language: PhraseLanguageCode;
  category?: "all" | PhraseCategorySlug;
  query?: string;
  emergencyOnly?: boolean;
  allergyOnly?: boolean;
  favoritesOnly?: boolean;
  favoriteIds?: ReadonlySet<string>;
}

export function getReviewBadgeMeta(status: PhraseReviewStatus | undefined): {
  variant: "success" | "amber" | "danger" | "muted";
  label: string;
} {
  if (status === "reviewed") {
    return { variant: "success", label: "Human reviewed" };
  }
  if (status === "pending_review") {
    return { variant: "amber", label: "Pending review" };
  }
  if (status === "needs_revision") {
    return { variant: "danger", label: "Needs revision" };
  }
  return { variant: "amber", label: "Needs verification" };
}

export function queryPhraseEntries(options: PhraseFilterOptions): CombinedPhraseEntry[] {
  const {
    language,
    category = "all",
    query = "",
    emergencyOnly = false,
    allergyOnly = false,
    favoritesOnly = false,
    favoriteIds,
  } = options;

  const q = query.trim().toLowerCase();
  const translationsByPhrase = new Map(
    PHRASEBOOK_TRANSLATIONS.filter((t) => t.languageCode === language).map((t) => [t.phraseId, t]),
  );

  const results: CombinedPhraseEntry[] = [];
  for (const phrase of PHRASEBOOK_PHRASES) {
    const translation = translationsByPhrase.get(phrase.id);
    if (!translation) continue;
    if (category !== "all" && phrase.category !== category) continue;
    if (emergencyOnly && phrase.category !== "emergency" && phrase.emergencyType === null) continue;
    if (allergyOnly && !phrase.isAllergyRelated) continue;
    if (favoritesOnly && !favoriteIds?.has(phrase.id)) continue;

    if (q) {
      const haystack = [
        phrase.englishText,
        phrase.category,
        phrase.notes,
        phrase.contextTags.join(" "),
        translation.translatedText,
        translation.transliteration,
        translation.usageNote,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) continue;
    }

    results.push({ phrase, translation });
  }

  return results;
}
