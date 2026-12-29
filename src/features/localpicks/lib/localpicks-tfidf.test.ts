import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  DEFAULT_LOCALPICKS_ORIGIN,
  LOCALPICKS_DEMO_CLOCK_ISO,
  LOCALPICKS_SCORE_WEIGHTS,
} from "@/features/localpicks/lib/localpicks-constants";
import {
  rankLocalPickExperiences,
  scoreAndProjectExperience,
} from "@/features/localpicks/lib/localpicks-scoring";
import {
  buildLocalPickDocumentText,
  buildTfIdfIndex,
  computeCosineSimilarity,
  computeNdcgAtK,
  computePrecisionAtK,
  computeRecallAtK,
  LOCALPICKS_TFIDF_MIN_COVERAGE_LONG,
  LOCALPICKS_TFIDF_MIN_SCORE,
  normalizePluralToken,
  scoreQueryAgainstIndex,
  tokenizeText,
} from "@/features/localpicks/lib/localpicks-tfidf";
import type { LocalPickExperienceInput, LocalPickSearchFilters } from "@/features/localpicks/types";
import type { SupportedStateId } from "@/lib/state-theme";

const OFFICIAL_SEED_SQL = readFileSync(
  resolve(process.cwd(), "supabase/seed_localpicks_six_states_official.sql"),
  "utf8",
);

function splitSqlValues(tupleLine: string): string[] {
  const inner = tupleLine.replace(/^\(/, "").replace(/\),?$/, "");
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === "'") {
      if (inQuotes && inner[i + 1] === "'") {
        current += "'";
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  fields.push(current.trim());
  return fields;
}

function loadOfficialSixStateExperiences(): LocalPickExperienceInput[] {
  const lines = OFFICIAL_SEED_SQL.split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("('official-"));

  return lines.map((line, index) => {
    const fields = splitSqlValues(line);
    const lat = Number((fields[9] ?? "0").replace("::double precision", ""));
    const lng = Number((fields[10] ?? "0").replace("::double precision", ""));
    const categorySlug = fields[3] ?? "heritage";
    const categoryName = categorySlug.charAt(0).toUpperCase() + categorySlug.slice(1);
    const state = (fields[4] ?? "maharashtra") as SupportedStateId;

    return {
      id: 1000 + index,
      slug: fields[0] ?? `official-${index}`,
      title: fields[1] ?? "",
      description: fields[2] ?? "",
      host: {
        id: 900,
        slug: "official-maharashtra-public-directory",
        displayName: "System Record · Official Public Directory",
        bio: "Official government and public institutional attraction directory.",
        homeArea: "National Directory",
        isSynthetic: false,
        isDemo: false,
        isPublished: true,
      },
      verification: null,
      category: { id: 100 + index, slug: categorySlug, name: categoryName },
      tags: [],
      area: fields[6] ?? "",
      city: fields[7] ?? "",
      state,
      district: fields[5] ?? null,
      address: fields[8] ?? null,
      sensitive: false,
      publicLatitude: lat,
      publicLongitude: lng,
      areaCentroidLatitude: lat,
      areaCentroidLongitude: lng,
      costInr: null,
      costIncludes: "Entry fee not verified",
      durationMin: null,
      status: "approved",
      capacity: null,
      offPeak: "",
      publicMeeting: fields[11] ?? "",
      officialWebsite: fields[12] ?? null,
      openingHours: null,
      imageUrl: null,
      sourceName: fields[13] ?? null,
      sourceUrl: fields[14] ?? null,
      sourceType: "government",
      verifiedAt: "2026-12-27T00:00:00Z",
      dataStatus: "verified",
      reviews: [],
      crowdObservations: [],
      isSynthetic: false,
      isDemo: false,
      isPublished: true,
    };
  });
}

function makeBaseFilters(overrides: Partial<LocalPickSearchFilters> = {}): LocalPickSearchFilters {
  return {
    originLat: DEFAULT_LOCALPICKS_ORIGIN.lat,
    originLng: DEFAULT_LOCALPICKS_ORIGIN.lng,
    radiusMeters: null,
    area: "all",
    state: "all",
    dataset: "official",
    categorySlug: "all",
    selectedTagIds: [],
    maxBudgetInr: null,
    maxDurationMin: null,
    verifiedOnly: false,
    crowdPreference: "low",
    query: "",
    asOf: LOCALPICKS_DEMO_CLOCK_ISO,
    ...overrides,
  };
}

describe("LocalPicks TF-IDF content-based recommendation engine (Phase 1.1)", () => {
  it("preserves all six scoring weights summing to 1.0", () => {
    const sum =
      LOCALPICKS_SCORE_WEIGHTS.authenticity +
      LOCALPICKS_SCORE_WEIGHTS.interestMatch +
      LOCALPICKS_SCORE_WEIGHTS.crowdPreference +
      LOCALPICKS_SCORE_WEIGHTS.hostCredibility +
      LOCALPICKS_SCORE_WEIGHTS.budgetMatch +
      LOCALPICKS_SCORE_WEIGHTS.distance;
    assert.ok(Math.abs(sum - 1) < 1e-9, `Expected weights to sum to 1, got ${sum}`);
    assert.equal(LOCALPICKS_SCORE_WEIGHTS.interestMatch, 0.25);
  });

  it("applies conservative plural normalization without corrupting proper names", () => {
    assert.equal(normalizePluralToken("forts"), "fort");
    assert.equal(normalizePluralToken("beaches"), "beach");
    assert.equal(normalizePluralToken("caves"), "cave");
    assert.equal(normalizePluralToken("temples"), "temple");
    assert.equal(normalizePluralToken("sanctuaries"), "sanctuary");

    // Proper names and singular words ending in -as/-is/-os/-ss/-us remain intact
    assert.equal(normalizePluralToken("manas"), "manas");
    assert.equal(normalizePluralToken("kailas"), "kailas");
    assert.equal(normalizePluralToken("pass"), "pass");
    assert.equal(normalizePluralToken("madras"), "madras");
    assert.equal(normalizePluralToken("bus"), "bus");
  });

  it("tokenizes text cleanly, removes travel stopwords, and uses the five core fields", () => {
    const tokens = tokenizeText(
      "Where can I visit ancient rock-cut Buddhist caves and beaches near India?",
    );
    assert.deepEqual(tokens, ["ancient", "rock", "cut", "buddhist", "cave", "beach"]);

    const corpus = loadOfficialSixStateExperiences();
    assert.equal(corpus.length, 60, "Expected 60 official attractions in six-state seed");

    const ajanta = corpus.find((exp) => exp.slug === "official-ajanta-caves-mh");
    assert.ok(ajanta);
    const docText = buildLocalPickDocumentText(ajanta);
    assert.ok(docText.includes("Ajanta Caves"));
    assert.ok(docText.includes("Heritage"));
    assert.ok(docText.includes("Chhatrapati Sambhajinagar"));
    assert.ok(docText.includes("maharashtra"));
    assert.ok(docText.includes("murals"));
  });

  it("prevents whole-word bypasses like 'fortification' matching 'fort' with score 0", () => {
    const corpus = loadOfficialSixStateExperiences();
    const ranked = rankLocalPickExperiences(corpus, makeBaseFilters({ query: "fort" }));

    assert.ok(ranked.length > 0);
    // Shaniwar Wada contains "fortification" (not whole-word "fort"), so it must NOT outrank actual forts
    assert.ok(
      !ranked.some((item) => item.slug === "official-shaniwar-wada-pune"),
      "Expected Shaniwar Wada ('fortification') not to match whole-word query 'fort'",
    );
    assert.ok(
      ranked.every((item) => item.score.interestMatch >= LOCALPICKS_TFIDF_MIN_SCORE),
      "Expected every returned TF-IDF match to meet the tuned minimum score threshold",
    );
  });

  it("handles empty queries, stopword-only queries, unknown interests, and zero vectors gracefully", () => {
    const corpus = loadOfficialSixStateExperiences();
    const index = buildTfIdfIndex(corpus);

    const emptyScores = scoreQueryAgainstIndex("", index);
    for (const score of emptyScores.values()) {
      assert.equal(score, 0);
      assert.ok(Number.isFinite(score));
    }

    const stopwordScores = scoreQueryAgainstIndex("where can I visit a good place in india", index);
    for (const score of stopwordScores.values()) {
      assert.equal(score, 0);
    }

    const unknownScores = scoreQueryAgainstIndex("zzzzquantumxyz nonexistentterm", index);
    for (const score of unknownScores.values()) {
      assert.equal(score, 0);
      assert.ok(Number.isFinite(score));
    }

    assert.equal(computeCosineSimilarity(new Map(), 0, new Map([["fort", 1]]), 1), 0);

    // No query + no tags retains exact neutral interestMatch = 50
    const neutralRanked = rankLocalPickExperiences(corpus, makeBaseFilters());
    assert.equal(neutralRanked.length, 60);
    assert.equal(neutralRanked[0]?.score.interestMatch, 50);

    // Unknown and noisy 1-relevant-word spam queries return zero false positives
    for (const noisyQuery of [
      "zzzzquantumxyz",
      "sushi ramen karaoke tokyo",
      "best cheap pizza delivery near fort",
      "urgent plumber electrician laptop repair beach",
      "stock market mutual fund tax tips rhinoceros",
    ]) {
      const results = rankLocalPickExperiences(corpus, makeBaseFilters({ query: noisyQuery }));
      assert.equal(
        results.length,
        0,
        `Expected 0 false positives for "${noisyQuery}", got ${results.length}`,
      );
    }
  });

  it("builds TF-IDF index strictly AFTER non-query hard filters and preserves redaction", () => {
    const corpus = loadOfficialSixStateExperiences();
    const ajanta = corpus.find((exp) => exp.slug === "official-ajanta-caves-mh");
    assert.ok(ajanta);

    const sensitiveCopy: LocalPickExperienceInput = {
      ...ajanta,
      id: 9991,
      sensitive: true,
    };
    const pendingCopy: LocalPickExperienceInput = {
      ...ajanta,
      id: 9992,
      status: "pending",
    };
    const demoCopy: LocalPickExperienceInput = {
      ...ajanta,
      id: 9993,
      isDemo: true,
      isSynthetic: true,
      dataStatus: "demo",
    };
    const otherStateCopy: LocalPickExperienceInput = {
      ...ajanta,
      id: 9994,
      state: "kerala",
    };

    const ranked = rankLocalPickExperiences(
      [sensitiveCopy, pendingCopy, demoCopy, otherStateCopy],
      makeBaseFilters({
        state: "maharashtra",
        dataset: "official",
        query: "buddhist caves murals",
      }),
    );

    assert.equal(ranked.length, 1);
    assert.equal(ranked[0]?.id, 9991);
    assert.equal(ranked[0]?.publicLatitude, null);
    assert.equal(ranked[0]?.publicLongitude, null);
    assert.equal(ranked[0]?.distanceKm, null);
    assert.equal(ranked[0]?.coordinateDisclosure, "generalized_area_only");
  });

  it("blends tag interestMatch (50%) and TF-IDF similarity (50%) when both are provided", () => {
    const corpus = loadOfficialSixStateExperiences();
    const ajanta = corpus.find((exp) => exp.slug === "official-ajanta-caves-mh");
    assert.ok(ajanta);

    const taggedExp: LocalPickExperienceInput = {
      ...ajanta,
      tags: [{ id: 7, slug: "heritage", name: "heritage", isCultural: true }],
    };

    const { projected } = scoreAndProjectExperience(
      taggedExp,
      makeBaseFilters({ query: "buddhist caves", selectedTagIds: [7, 8] }),
      80,
    );
    assert.equal(projected.score.interestMatch, 65);
  });

  it("evaluates baseline vs. enhanced across 35 varied six-state queries", () => {
    const corpus = loadOfficialSixStateExperiences();
    assert.equal(corpus.length, 60);

    const suite: readonly {
      kind: "single" | "plural" | "natural" | "mixed" | "misspelling" | "synonym" | "negative";
      state: SupportedStateId | "all";
      query: string;
      relevant: readonly string[];
    }[] = [
      // Single-word (6)
      {
        kind: "single",
        state: "all",
        query: "fort",
        relevant: [
          "official-panhala-fort-mh",
          "official-agra-fort-up",
          "official-jhansi-fort-up",
          "official-amber-fort-rj",
          "official-chittorgarh-fort-rj",
          "official-kumbhalgarh-fort-rj",
          "official-ranthambore-fort-rj",
          "official-jaisalmer-fort-rj",
          "official-mehrangarh-fort-rj",
          "official-kangra-fort-hp",
          "official-fort-st-angelo-kl",
          "official-fort-kochi-kl",
          "official-bekal-fort-kl",
        ],
      },
      {
        kind: "single",
        state: "assam",
        query: "silk",
        relevant: ["official-sualkuchi-weaving-as"],
      },
      { kind: "single", state: "uttar-pradesh", query: "taj", relevant: ["official-taj-mahal-up"] },
      {
        kind: "single",
        state: "rajasthan",
        query: "jaipur",
        relevant: [
          "official-amber-fort-rj",
          "official-hawa-mahal-rj",
          "official-jantar-mantar-jaipur-rj",
        ],
      },
      {
        kind: "single",
        state: "himachal-pradesh",
        query: "spiti",
        relevant: ["official-key-monastery-hp", "official-rohtang-pass-hp"],
      },
      {
        kind: "single",
        state: "kerala",
        query: "beach",
        relevant: ["official-tarkarli-beach-mh", "official-kovalam-beach-kl"],
      },
      // Plurals (5)
      {
        kind: "plural",
        state: "all",
        query: "forts",
        relevant: [
          "official-panhala-fort-mh",
          "official-agra-fort-up",
          "official-jhansi-fort-up",
          "official-amber-fort-rj",
          "official-chittorgarh-fort-rj",
          "official-kumbhalgarh-fort-rj",
          "official-ranthambore-fort-rj",
          "official-jaisalmer-fort-rj",
          "official-mehrangarh-fort-rj",
          "official-kangra-fort-hp",
          "official-fort-st-angelo-kl",
          "official-fort-kochi-kl",
          "official-bekal-fort-kl",
        ],
      },
      {
        kind: "plural",
        state: "all",
        query: "beaches",
        relevant: ["official-tarkarli-beach-mh", "official-kovalam-beach-kl"],
      },
      {
        kind: "plural",
        state: "all",
        query: "caves",
        relevant: [
          "official-ajanta-caves-mh",
          "official-ellora-caves-mh",
          "official-elephanta-caves-mh",
          "official-edakkal-caves-kl",
        ],
      },
      {
        kind: "plural",
        state: "all",
        query: "temples",
        relevant: [
          "official-trimbakeshwar-mh",
          "official-kamakhya-temple-as",
          "official-hadimba-temple-hp",
          "official-baijnath-temple-hp",
          "official-padmanabhaswamy-temple-kl",
          "official-masroor-temples-hp",
        ],
      },
      {
        kind: "plural",
        state: "all",
        query: "sanctuaries",
        relevant: [
          "official-manas-national-park-as",
          "official-keoladeo-bharatpur-rj",
          "official-periyar-national-park-kl",
          "official-ajanta-caves-mh",
        ],
      },
      // Natural-language across all 6 states (12)
      {
        kind: "natural",
        state: "maharashtra",
        query: "buddhist rock cut caves murals",
        relevant: ["official-ajanta-caves-mh", "official-ellora-caves-mh"],
      },
      {
        kind: "natural",
        state: "maharashtra",
        query: "maratha hill fort peshwas pune",
        relevant: ["official-shaniwar-wada-pune", "official-panhala-fort-mh"],
      },
      {
        kind: "natural",
        state: "assam",
        query: "brahmaputra river island shrine",
        relevant: ["official-majuli-island-as", "official-umananda-island-as"],
      },
      {
        kind: "natural",
        state: "assam",
        query: "handloom muga silk weaving gamosa",
        relevant: ["official-sualkuchi-weaving-as"],
      },
      {
        kind: "natural",
        state: "uttar-pradesh",
        query: "mughal red sandstone fortress agra",
        relevant: ["official-agra-fort-up", "official-fatehpur-sikri-up"],
      },
      {
        kind: "natural",
        state: "uttar-pradesh",
        query: "buddhist pilgrimage sermon museum",
        relevant: ["official-sarnath-up", "official-kushinagar-up"],
      },
      {
        kind: "natural",
        state: "rajasthan",
        query: "jaipur pink sandstone observatory sundial",
        relevant: ["official-hawa-mahal-rj", "official-jantar-mantar-jaipur-rj"],
      },
      {
        kind: "natural",
        state: "rajasthan",
        query: "sandstone desert fort thar jodhpur",
        relevant: ["official-jaisalmer-fort-rj", "official-mehrangarh-fort-rj"],
      },
      {
        kind: "natural",
        state: "himachal-pradesh",
        query: "spiti valley tibetan monastery pass",
        relevant: ["official-key-monastery-hp", "official-rohtang-pass-hp"],
      },
      {
        kind: "natural",
        state: "himachal-pradesh",
        query: "kangra valley ancient stone temple fort",
        relevant: [
          "official-kangra-fort-hp",
          "official-masroor-temples-hp",
          "official-baijnath-temple-hp",
        ],
      },
      {
        kind: "natural",
        state: "kerala",
        query: "arabian sea coastal fort kannur",
        relevant: ["official-fort-st-angelo-kl", "official-bekal-fort-kl"],
      },
      {
        kind: "natural",
        state: "kerala",
        query: "western ghats wildlife tea hills",
        relevant: [
          "official-periyar-national-park-kl",
          "official-munnar-hills-kl",
          "official-athirappilly-falls-kl",
        ],
      },
      // Mixed-interest (2)
      {
        kind: "mixed",
        state: "all",
        query: "forts beaches wildlife",
        relevant: [
          "official-manas-national-park-as",
          "official-periyar-national-park-kl",
          "official-tarkarli-beach-mh",
          "official-kovalam-beach-kl",
        ],
      },
      {
        kind: "mixed",
        state: "all",
        query: "silk weaving museum tea",
        relevant: [
          "official-sualkuchi-weaving-as",
          "official-sarnath-up",
          "official-munnar-hills-kl",
        ],
      },
      // Misspellings & synonyms (tracked honestly — NOT claimed as supported!) (4)
      {
        kind: "misspelling",
        state: "maharashtra",
        query: "ajenta cavs",
        relevant: ["official-ajanta-caves-mh"],
      },
      {
        kind: "misspelling",
        state: "kerala",
        query: "munar hils",
        relevant: ["official-munnar-hills-kl"],
      },
      {
        kind: "synonym",
        state: "maharashtra",
        query: "castle stronghold",
        relevant: ["official-panhala-fort-mh"],
      },
      {
        kind: "synonym",
        state: "assam",
        query: "rhino safari",
        relevant: ["official-kaziranga-national-park-as"],
      },
      // Irrelevant & noisy 1-relevant-word negative queries (6)
      { kind: "negative", state: "all", query: "sushi ramen karaoke tokyo", relevant: [] },
      { kind: "negative", state: "all", query: "gaming laptop graphics card price", relevant: [] },
      { kind: "negative", state: "all", query: "dentist root canal clinic", relevant: [] },
      {
        kind: "negative",
        state: "all",
        query: "best cheap pizza delivery near fort",
        relevant: [],
      },
      {
        kind: "negative",
        state: "all",
        query: "urgent plumber electrician laptop repair beach",
        relevant: [],
      },
      {
        kind: "negative",
        state: "all",
        query: "stock market mutual fund tax tips rhinoceros",
        relevant: [],
      },
    ];

    let baseP = 0;
    let baseR = 0;
    let baseN = 0;
    let enhP = 0;
    let enhR = 0;
    let enhN = 0;
    let posCount = 0;
    let baseNegFp = 0;
    let enhNegFp = 0;
    let negCount = 0;

    console.log(
      `\n=== LocalPicks Phase 1.1 Evaluation (n=${suite.length}, minScore=${LOCALPICKS_TFIDF_MIN_SCORE}, minCovLong=${LOCALPICKS_TFIDF_MIN_COVERAGE_LONG}) ===`,
    );

    for (const tc of suite) {
      const filters = makeBaseFilters({ query: tc.query });
      const baseSlugs = corpus
        .map((exp) => scoreAndProjectExperience(exp, filters))
        .filter((item) => item.passedHardFilters)
        .map((item) => item.projected)
        .sort((a, b) => b.score.totalScore - a.score.totalScore || a.id - b.id)
        .map((item) => item.slug);

      const enhSlugs = rankLocalPickExperiences(corpus, filters).map((item) => item.slug);

      if (tc.kind === "negative") {
        negCount += 1;
        if (baseSlugs.length > 0) baseNegFp += 1;
        if (enhSlugs.length > 0) enhNegFp += 1;
        continue;
      }

      const relSet = new Set(tc.relevant);
      posCount += 1;
      baseP += computePrecisionAtK(baseSlugs, relSet, 5);
      baseR += computeRecallAtK(baseSlugs, relSet, 5);
      baseN += computeNdcgAtK(baseSlugs, relSet, 5);
      enhP += computePrecisionAtK(enhSlugs, relSet, 5);
      enhR += computeRecallAtK(enhSlugs, relSet, 5);
      enhN += computeNdcgAtK(enhSlugs, relSet, 5);
    }

    const baseMeanP = baseP / posCount;
    const baseMeanR = baseR / posCount;
    const baseMeanN = baseN / posCount;
    const enhMeanP = enhP / posCount;
    const enhMeanR = enhR / posCount;
    const enhMeanN = enhN / posCount;
    const baseFpr = baseNegFp / negCount;
    const enhFpr = enhNegFp / negCount;

    console.log(
      `Positive (n=${posCount}, includes unsupported typos/synonyms): ` +
        `Base P@5=${baseMeanP.toFixed(4)} R@5=${baseMeanR.toFixed(4)} NDCG@5=${baseMeanN.toFixed(4)} | ` +
        `Enhanced P@5=${enhMeanP.toFixed(4)} R@5=${enhMeanR.toFixed(4)} NDCG@5=${enhMeanN.toFixed(4)}`,
    );
    console.log(
      `Negative FPR (n=${negCount}): Base=${baseFpr.toFixed(3)} (${baseNegFp}/${negCount}) | Enhanced=${enhFpr.toFixed(3)} (${enhNegFp}/${negCount})\n`,
    );

    assert.ok(enhMeanP > baseMeanP, "Expected enhanced P@5 > baseline P@5");
    assert.ok(enhMeanR > baseMeanR, "Expected enhanced R@5 > baseline R@5");
    assert.ok(enhMeanN > baseMeanN, "Expected enhanced NDCG@5 > baseline NDCG@5");
    assert.equal(enhNegFp, 0, "Expected 0 false positives across negative/spam queries");
  });
});
