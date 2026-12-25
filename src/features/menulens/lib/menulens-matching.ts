import type { DishMatchResult, MenuDishDefinition } from "../types";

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

function normalizeDevanagari(text: string): string {
  return sanitizeMenuText(text)
    .replace(/[\u0964\u0965.,/#!$%^&*;:{}=\-_`~()₹0-9]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Small curated romanization aliases bridging common Marathi/Hindi menu spellings
 * to seeded dishes in dishes.csv without inventing any nutritional claims.
 */
const DISH_ALIAS_MAP: Readonly<Record<string, string>> = {
  "kande pohe": "kanda pohe",
  "kanda poha": "kanda pohe",
  pohe: "poha",
  "varan bhaat": "varan bhat",
  pithla: "pithla",
  pithale: "pithla",
  "ukdiche modak": "ukadiche modak",
  "sol kadhi": "solkadhi",
  "pav bhaaji": "pav bhaji",
  "wada pav": "vada pav",
};

function tokenOverlapScore(queryNorm: string, dishNorm: string): number {
  const tokensQ = new Set(queryNorm.split(" ").filter((t) => t.length >= 2));
  const tokensD = new Set(dishNorm.split(" ").filter((t) => t.length >= 2));
  if (tokensQ.size === 0 || tokensD.size === 0) return 0;

  let overlap = 0;
  let strongSpecificMatch = false;
  for (const t of tokensD) {
    if (tokensQ.has(t)) {
      overlap++;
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

export function matchMenuItemToDish(
  rawName: string,
  dishes: readonly MenuDishDefinition[],
): DishMatchResult {
  const safeName = sanitizeMenuText(rawName);
  if (!safeName) {
    return {
      dish: null,
      matchStatus: "unmatched",
      confidence: 0,
      matchedVia: "none",
    };
  }

  const latinQuery = normalizeLatin(safeName);
  const mrQuery = normalizeDevanagari(safeName);

  // 1. Exact English / Marathi matches
  for (const dish of dishes) {
    if (latinQuery && normalizeLatin(dish.name) === latinQuery) {
      return {
        dish,
        matchStatus: "confirmed",
        confidence: 1,
        matchedVia: "exact_name",
      };
    }
    if (mrQuery && normalizeDevanagari(dish.nameMr) === mrQuery) {
      return {
        dish,
        matchStatus: "confirmed",
        confidence: 1,
        matchedVia: "exact_marathi",
      };
    }
  }

  // 2. Known romanization alias check
  const aliasTarget = latinQuery ? DISH_ALIAS_MAP[latinQuery] : undefined;
  if (aliasTarget) {
    const matched = dishes.find((d) => normalizeLatin(d.name) === aliasTarget);
    if (matched) {
      return {
        dish: matched,
        matchStatus: "confirmed",
        confidence: 0.92,
        matchedVia: "alias",
      };
    }
  }

  // 3. Conservative token overlap fallback -> marked 'uncertain' for manual review
  let bestDish: MenuDishDefinition | null = null;
  let bestScore = 0;

  for (const dish of dishes) {
    const scoreEn = latinQuery ? tokenOverlapScore(latinQuery, normalizeLatin(dish.name)) : 0;
    const scoreMr = mrQuery ? tokenOverlapScore(mrQuery, normalizeDevanagari(dish.nameMr)) : 0;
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
      matchedVia: "fuzzy_token",
    };
  }

  return {
    dish: null,
    matchStatus: "unmatched",
    confidence: 0,
    matchedVia: "none",
  };
}
