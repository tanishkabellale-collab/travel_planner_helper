import type { DishMatchCandidateSummary, DishMatchResult, MenuDishDefinition } from "../types";
import {
  buildDishNgramIndex,
  MENULENS_NGRAM_AMBIGUITY_MARGIN,
  MENULENS_NGRAM_AMBIGUOUS_THRESHOLD,
  MENULENS_NGRAM_CONFIDENT_THRESHOLD,
  type NgramThresholdOptions,
  normalizeDevanagariText,
  normalizeOcrConfusions,
  scoreDishNgrams,
} from "./menulens-ngram";

/**
 * Treats uploaded OCR/menu text strictly as untrusted data, never instructions.
 * Strips ASCII control characters and normalizes whitespace.
 */
export function sanitizeMenuText(rawText: string): string {
  let stripped = "";
  for (const ch of rawText) {
    const code = ch.charCodeAt(0);
    stripped += code <= 31 || code === 127 ? " " : ch;
  }
  return stripped.replace(/\s+/g, " ").trim().slice(0, 300);
}

function normalizeLatin(text: string): string {
  return sanitizeMenuText(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Curated romanization aliases bridging common Marathi/Hindi menu spellings
 * to seeded dishes in supabase/seed_menulens.sql and menulens-translate.ts.
 * Does not invent any dishes, ingredients, or nutritional claims.
 *
 * Fixed bugs vs. earlier draft:
 * - "varan bhat" -> "varan bhaat" (matches seeded dish name "Varan Bhaat")
 * - "solkadhi"   -> "sol kadhi"   (matches seeded dish name "Sol Kadhi")
 */
export const DISH_ALIAS_MAP: Readonly<Record<string, string>> = {
  "kande pohe": "kanda pohe",
  "kanda poha": "kanda pohe",
  pohe: "poha",
  "varan bhat": "varan bhaat",
  pithla: "pithla",
  pithale: "pithla",
  "ukdiche modak": "ukadiche modak",
  solkadhi: "sol kadhi",
  "pav bhaaji": "pav bhaji",
  "wada pav": "vada pav",
  jhunka: "zunka",
  "zunka bhakar": "zunka",
};

function buildAliasesByCanonicalName(): Record<string, string[]> {
  const grouped: Record<string, string[]> = {};
  for (const [alias, canonical] of Object.entries(DISH_ALIAS_MAP)) {
    const list = grouped[canonical] ?? [];
    if (alias !== canonical && !list.includes(alias)) {
      list.push(alias);
    }
    grouped[canonical] = list;
  }
  return grouped;
}

const ALIASES_BY_CANONICAL_NAME = buildAliasesByCanonicalName();

function tokenOverlapScore(queryNorm: string, dishNorm: string): number {
  const tokensQ = new Set(queryNorm.split(" ").filter((t) => t.length >= 2));
  const tokensD = new Set(dishNorm.split(" ").filter((t) => t.length >= 2));
  if (tokensQ.size === 0 || tokensD.size === 0) return 0;

  let overlap = 0;
  let strongSpecificMatch = false;
  for (const t of tokensD) {
    if (tokensQ.has(t)) {
      overlap += 1;
      if (t.length >= 5) {
        strongSpecificMatch = true;
      }
    }
  }
  if (overlap === 0) return 0;

  const dice = (2 * overlap) / (tokensQ.size + tokensD.size);
  const dishCoverage = overlap / tokensD.size;
  if (strongSpecificMatch && dishCoverage >= 0.5) {
    return Math.max(dice, dishCoverage);
  }
  return dice;
}

/**
 * Legacy baseline token-overlap matcher preserved for A/B evaluation comparison.
 */
export function matchMenuItemBaseline(
  rawName: string,
  dishes: readonly MenuDishDefinition[],
): DishMatchResult {
  const safeName = sanitizeMenuText(rawName);
  if (!safeName) {
    return {
      dish: null,
      matchStatus: "unmatched",
      confidence: 0,
      confidenceTier: "unmatched",
      candidates: [],
      matchedVia: "none",
    };
  }

  const latinQuery = normalizeLatin(safeName);
  const mrQuery = normalizeDevanagariText(safeName);

  for (const dish of dishes) {
    if (latinQuery && normalizeLatin(dish.name) === latinQuery) {
      return {
        dish,
        matchStatus: "confirmed",
        confidence: 1,
        confidenceTier: "confident",
        candidates: [
          {
            dishId: dish.id,
            name: dish.name,
            nameMr: dish.nameMr,
            score: 1,
            matchedField: "name_en",
          },
        ],
        matchedVia: "exact_name",
      };
    }
    if (mrQuery && normalizeDevanagariText(dish.nameMr) === mrQuery) {
      return {
        dish,
        matchStatus: "confirmed",
        confidence: 1,
        confidenceTier: "confident",
        candidates: [
          {
            dishId: dish.id,
            name: dish.name,
            nameMr: dish.nameMr,
            score: 1,
            matchedField: "name_mr",
          },
        ],
        matchedVia: "exact_marathi",
      };
    }
  }

  const aliasTarget = latinQuery ? DISH_ALIAS_MAP[latinQuery] : undefined;
  if (aliasTarget) {
    const matched = dishes.find((d) => normalizeLatin(d.name) === aliasTarget);
    if (matched) {
      return {
        dish: matched,
        matchStatus: "confirmed",
        confidence: 0.92,
        confidenceTier: "confident",
        candidates: [
          {
            dishId: matched.id,
            name: matched.name,
            nameMr: matched.nameMr,
            score: 0.92,
            matchedField: "alias",
          },
        ],
        matchedVia: "alias",
      };
    }
  }

  let bestDish: MenuDishDefinition | null = null;
  let bestScore = 0;

  for (const dish of dishes) {
    const scoreEn = latinQuery ? tokenOverlapScore(latinQuery, normalizeLatin(dish.name)) : 0;
    const scoreMr = mrQuery ? tokenOverlapScore(mrQuery, normalizeDevanagariText(dish.nameMr)) : 0;
    const score = Math.max(scoreEn, scoreMr);
    if (score > bestScore) {
      bestScore = score;
      bestDish = dish;
    }
  }

  if (bestDish && bestScore >= 0.45) {
    return {
      dish: bestDish,
      matchStatus: "uncertain",
      confidence: Math.round(bestScore * 100) / 100,
      confidenceTier: "ambiguous",
      candidates: [
        {
          dishId: bestDish.id,
          name: bestDish.name,
          nameMr: bestDish.nameMr,
          score: Math.round(bestScore * 100) / 100,
          matchedField: "name_en",
        },
      ],
      matchedVia: "fuzzy_token",
    };
  }

  return {
    dish: null,
    matchStatus: "unmatched",
    confidence: 0,
    confidenceTier: "unmatched",
    candidates: [],
    matchedVia: "none",
  };
}

/**
 * Enhanced dish matcher using exact name/alias matching followed by character
 * n-gram (2..4) TF-IDF + cosine similarity with OCR confusion normalization.
 *
 * Safety contract:
 * - Confident matches (`confirmed`) require exact match, documented alias, or
 *   high n-gram similarity WITH a clear margin over the runner-up candidate.
 * - Ambiguous matches (`uncertain`) return ranked candidate suggestions and
 *   NEVER auto-confirm or silently infer recipe ingredients.
 * - Weak/unknown inputs (`unmatched`) abstain cleanly.
 */
export function matchMenuItemToDish(
  rawName: string,
  dishes: readonly MenuDishDefinition[],
  thresholdOptions: NgramThresholdOptions = {},
): DishMatchResult {
  const safeName = sanitizeMenuText(rawName);
  if (!safeName || dishes.length === 0) {
    return {
      dish: null,
      matchStatus: "unmatched",
      confidence: 0,
      confidenceTier: "unmatched",
      candidates: [],
      matchedVia: "none",
    };
  }

  const latinQuery = normalizeLatin(safeName);
  const ocrQuery = normalizeOcrConfusions(safeName);
  const mrQuery = normalizeDevanagariText(safeName);

  // 1. Exact English / Marathi matches
  for (const dish of dishes) {
    if (latinQuery && normalizeLatin(dish.name) === latinQuery) {
      return {
        dish,
        matchStatus: "confirmed",
        confidence: 1,
        confidenceTier: "confident",
        candidates: [
          {
            dishId: dish.id,
            name: dish.name,
            nameMr: dish.nameMr,
            score: 1,
            matchedField: "name_en",
          },
        ],
        matchedVia: "exact_name",
      };
    }
    if (mrQuery && normalizeDevanagariText(dish.nameMr) === mrQuery) {
      return {
        dish,
        matchStatus: "confirmed",
        confidence: 1,
        confidenceTier: "confident",
        candidates: [
          {
            dishId: dish.id,
            name: dish.name,
            nameMr: dish.nameMr,
            score: 1,
            matchedField: "name_mr",
          },
        ],
        matchedVia: "exact_marathi",
      };
    }
  }

  // 2. Documented romanization alias check (also checks OCR-normalized spelling)
  const aliasTarget =
    (latinQuery ? DISH_ALIAS_MAP[latinQuery] : undefined) ??
    (ocrQuery ? DISH_ALIAS_MAP[ocrQuery] : undefined);
  if (aliasTarget) {
    const matched = dishes.find((d) => normalizeLatin(d.name) === aliasTarget);
    if (matched) {
      return {
        dish: matched,
        matchStatus: "confirmed",
        confidence: 0.92,
        confidenceTier: "confident",
        candidates: [
          {
            dishId: matched.id,
            name: matched.name,
            nameMr: matched.nameMr,
            score: 0.92,
            matchedField: "alias",
          },
        ],
        matchedVia: "alias",
      };
    }
  }

  // 3. Character n-gram TF-IDF + cosine similarity
  const confidentThreshold =
    thresholdOptions.confidentThreshold ?? MENULENS_NGRAM_CONFIDENT_THRESHOLD;
  const ambiguousThreshold =
    thresholdOptions.ambiguousThreshold ?? MENULENS_NGRAM_AMBIGUOUS_THRESHOLD;
  const ambiguityMargin = thresholdOptions.ambiguityMargin ?? MENULENS_NGRAM_AMBIGUITY_MARGIN;

  const index = buildDishNgramIndex(dishes, ALIASES_BY_CANONICAL_NAME);
  const scored = scoreDishNgrams(safeName, index, 5);
  const top = scored[0];
  if (!top || top.score < ambiguousThreshold) {
    return {
      dish: null,
      matchStatus: "unmatched",
      confidence: top ? Math.round(top.score * 100) / 100 : 0,
      confidenceTier: "unmatched",
      candidates: [],
      matchedVia: "none",
    };
  }

  // Reject multi-word ingredient lists (e.g. "पोहे, कांदा, शेंगदाणे, तेल, मोहरी.")
  // from masquerading as a single short dish match. Use ocrQuery for Latin text
  // and mrQuery only when Devanagari characters are present so embedded OCR digits
  // in Latin dish names (e.g. "Ch1cken Rassa") never split into extra words.
  const hasDevanagariQuery = /[\u0900-\u097F]/.test(mrQuery);
  const queryWordCount = hasDevanagariQuery
    ? mrQuery.split(" ").filter(Boolean).length
    : ocrQuery
      ? ocrQuery.split(" ").filter(Boolean).length
      : latinQuery.split(" ").filter(Boolean).length;
  const topDishText =
    top.matchedField === "name_mr"
      ? normalizeDevanagariText(top.dish.nameMr)
      : normalizeOcrConfusions(top.dish.name);
  const topDishWordCount = topDishText ? topDishText.split(" ").filter(Boolean).length : 1;
  if (queryWordCount >= 4 && topDishWordCount / queryWordCount < 0.5) {
    return {
      dish: null,
      matchStatus: "unmatched",
      confidence: 0,
      confidenceTier: "unmatched",
      candidates: [],
      matchedVia: "none",
    };
  }

  const candidateSummaries: DishMatchCandidateSummary[] = scored
    .filter((c) => c.score >= ambiguousThreshold)
    .slice(0, 3)
    .map((c) => ({
      dishId: c.dish.id,
      name: c.dish.name,
      nameMr: c.dish.nameMr,
      score: Math.round(c.score * 100) / 100,
      matchedField: c.matchedField,
    }));

  const runnerUp = scored[1];
  const margin = runnerUp ? top.score - runnerUp.score : top.score;
  const hasExtraModifiers = queryWordCount > topDishWordCount;

  // Confident ONLY if high similarity, clearly separated from #2 candidate,
  // AND the query does not contain extra unmatched modifiers (e.g. "Special Platter").
  if (top.score >= confidentThreshold && margin >= ambiguityMargin && !hasExtraModifiers) {
    return {
      dish: top.dish,
      matchStatus: "confirmed",
      confidence: Math.round(top.score * 100) / 100,
      confidenceTier: "confident",
      candidates: candidateSummaries,
      matchedVia: "ngram_tfidf",
    };
  }

  return {
    // Do NOT silently select an ambiguous dish; expose ranked candidates for user confirmation.
    dish: null,
    matchStatus: "uncertain",
    confidence: Math.round(top.score * 100) / 100,
    confidenceTier: "ambiguous",
    candidates: candidateSummaries,
    matchedVia: "ngram_tfidf",
  };
}
