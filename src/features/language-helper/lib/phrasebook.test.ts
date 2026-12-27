import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PHRASEBOOK_CATEGORIES,
  PHRASEBOOK_LANGUAGES,
  PHRASEBOOK_PHRASES,
  PHRASEBOOK_TRANSLATIONS,
} from "../data/phrasebook-seed";
import { getReviewBadgeMeta, queryPhraseEntries } from "./phrasebook-utils";

describe("Feature #9 Language & Phrase Helper (ported from origin/completed-features)", () => {
  it("loads exact starter counts: 4 languages, 9 categories, 27 phrases, 108 translations", () => {
    assert.equal(PHRASEBOOK_LANGUAGES.length, 4);
    assert.equal(PHRASEBOOK_CATEGORIES.length, 9);
    assert.equal(PHRASEBOOK_PHRASES.length, 27);
    assert.equal(PHRASEBOOK_TRANSLATIONS.length, 108);
  });

  it("keeps every starter translation marked unverified (never fabricates human review)", () => {
    for (const t of PHRASEBOOK_TRANSLATIONS) {
      assert.equal(t.reviewStatus, "unverified");
      assert.equal(t.translationSource, "curated_seed");
    }
    const badge = getReviewBadgeMeta("unverified");
    assert.equal(badge.label, "Needs verification");
  });

  it("filters accurately by language, search term, emergency mode, allergy flag, and favorites", () => {
    const hiAll = queryPhraseEntries({ language: "hi" });
    assert.equal(hiAll.length, 27);

    const emergency = queryPhraseEntries({ language: "hi", emergencyOnly: true });
    assert.ok(emergency.length >= 6);

    const allergy = queryPhraseEntries({ language: "ja", allergyOnly: true });
    assert.ok(allergy.length >= 3);

    const passport = queryPhraseEntries({ language: "fr", query: "passport" });
    assert.equal(passport.length, 1);

    const favs = queryPhraseEntries({
      language: "es",
      favoritesOnly: true,
      favoriteIds: new Set([PHRASEBOOK_PHRASES[0]?.id ?? ""]),
    });
    assert.equal(favs.length, 1);
  });
});
