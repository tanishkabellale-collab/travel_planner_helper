import type { MenuDishDefinition } from "../types";

export interface DishMatchCandidate {
  dish: MenuDishDefinition;
  /** Cosine similarity score in [0, 1], rounded to 3 decimals. */
  score: number;
  /** Which indexed representation produced the best score for this dish. */
  matchedField: "name_en" | "name_mr" | "alias";
}

export interface DishNgramVector {
  dish: MenuDishDefinition;
  field: "name_en" | "name_mr" | "alias";
  text: string;
  vector: Map<string, number>;
  norm: number;
}

export interface DishNgramIndex {
  documentCount: number;
  idf: Map<string, number>;
  entries: readonly DishNgramVector[];
}

export interface NgramThresholdOptions {
  /** Minimum similarity to classify a unique top match as confident (auto-confirmed). */
  confidentThreshold?: number;
  /** Minimum similarity to surface a candidate as ambiguous (requires user confirmation). */
  ambiguousThreshold?: number;
  /** Minimum gap between #1 and #2 scores required for a confident match. */
  ambiguityMargin?: number;
}

/**
 * Default thresholds tuned on the Menu Lens tuning split (separate from held-out).
 * Conservative by design: ambiguous or low-margin matches NEVER auto-confirm.
 */
export const MENULENS_NGRAM_CONFIDENT_THRESHOLD = 0.78;
export const MENULENS_NGRAM_AMBIGUOUS_THRESHOLD = 0.42;
export const MENULENS_NGRAM_AMBIGUITY_MARGIN = 0.1;

/**
 * Normalizes classic single-character OCR glyph confusions in Latin menu text
 * (e.g., "M1sal Pav" -> "misal pav", "P0ha" -> "poha", "5amosa" -> "samosa").
 * Only replaces digits/symbols that are commonly confused with letters by OCR.
 */
export function normalizeOcrConfusions(text: string): string {
  return text
    .toLowerCase()
    .replace(/\|/g, "l")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/5/g, "s")
    .replace(/8/g, "b")
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalizes Devanagari text while preserving combining marks and stripping punctuation/prices.
 */
export function normalizeDevanagariText(text: string): string {
  return text
    .replace(/[\u0964\u0965.,/#!$%^&*;:{}=\-_`~()₹0-9]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts word-padded character n-grams (default 2..4) across Unicode code points.
 * Works identically on Latin and Devanagari scripts and tolerates OCR insertions/deletions.
 */
export function extractCharNgrams(text: string, minN = 2, maxN = 4): string[] {
  const normalized = text.trim();
  if (!normalized) return [];

  const ngrams: string[] = [];
  const words = normalized.split(/\s+/).filter(Boolean);

  for (const word of words) {
    const chars = Array.from(`^${word}$`);
    for (let n = minN; n <= maxN; n += 1) {
      if (chars.length < n) continue;
      for (let i = 0; i <= chars.length - n; i += 1) {
        ngrams.push(chars.slice(i, i + n).join(""));
      }
    }
  }
  return ngrams;
}

function countFrequencies(tokens: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
}

function computeNorm(vector: ReadonlyMap<string, number>): number {
  let sumSq = 0;
  for (const w of vector.values()) {
    sumSq += w * w;
  }
  return Math.sqrt(sumSq);
}

function cosineSimilarity(
  vecA: ReadonlyMap<string, number>,
  normA: number,
  vecB: ReadonlyMap<string, number>,
  normB: number,
): number {
  if (normA === 0 || normB === 0 || vecA.size === 0 || vecB.size === 0) return 0;
  const [smaller, larger] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  let dot = 0;
  for (const [term, wA] of smaller.entries()) {
    const wB = larger.get(term);
    if (wB !== undefined) dot += wA * wB;
  }
  const sim = dot / (normA * normB);
  if (!Number.isFinite(sim)) return 0;
  return Math.max(0, Math.min(1, sim));
}

/**
 * Builds a character n-gram TF-IDF index over seeded dishes and their documented aliases.
 * Aliases must come strictly from the curated alias map (zero fabricated dishes).
 */
export function buildDishNgramIndex(
  dishes: readonly MenuDishDefinition[],
  aliasesByCanonicalName: Readonly<Record<string, readonly string[]>> = {},
): DishNgramIndex {
  const rawDocs: {
    dish: MenuDishDefinition;
    field: "name_en" | "name_mr" | "alias";
    text: string;
    counts: Map<string, number>;
  }[] = [];

  for (const dish of dishes) {
    const enNorm = normalizeOcrConfusions(dish.name);
    if (enNorm) {
      rawDocs.push({
        dish,
        field: "name_en",
        text: enNorm,
        counts: countFrequencies(extractCharNgrams(enNorm)),
      });
    }

    const mrNorm = normalizeDevanagariText(dish.nameMr);
    if (mrNorm) {
      rawDocs.push({
        dish,
        field: "name_mr",
        text: mrNorm,
        counts: countFrequencies(extractCharNgrams(mrNorm)),
      });
    }

    const aliases = aliasesByCanonicalName[enNorm] ?? [];
    for (const alias of aliases) {
      const aliasNorm = normalizeOcrConfusions(alias);
      if (!aliasNorm || aliasNorm === enNorm) continue;
      rawDocs.push({
        dish,
        field: "alias",
        text: aliasNorm,
        counts: countFrequencies(extractCharNgrams(aliasNorm)),
      });
    }
  }

  const documentCount = rawDocs.length;
  const df = new Map<string, number>();
  for (const doc of rawDocs) {
    for (const term of doc.counts.keys()) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }

  const idf = new Map<string, number>();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((documentCount + 1) / (count + 1)) + 1);
  }

  const entries: DishNgramVector[] = rawDocs.map((doc) => {
    const vector = new Map<string, number>();
    for (const [term, tf] of doc.counts.entries()) {
      const termIdf = idf.get(term);
      if (termIdf === undefined) continue;
      vector.set(term, (1 + Math.log(tf)) * termIdf);
    }
    return {
      dish: doc.dish,
      field: doc.field,
      text: doc.text,
      vector,
      norm: computeNorm(vector),
    };
  });

  return { documentCount, idf, entries };
}

/**
 * Ranks dishes against an untrusted OCR/menu dish name using character n-gram TF-IDF
 * cosine similarity. Keeps only the best-scoring representation per dish.
 */
export function scoreDishNgrams(
  rawQuery: string,
  index: DishNgramIndex,
  maxCandidates = 5,
): DishMatchCandidate[] {
  const latinNorm = normalizeOcrConfusions(rawQuery);
  const mrNorm = normalizeDevanagariText(rawQuery);
  const hasDevanagari = /[\u0900-\u097F]/.test(mrNorm);

  const queryNgrams = [
    ...(latinNorm ? extractCharNgrams(latinNorm) : []),
    ...(hasDevanagari ? extractCharNgrams(mrNorm) : []),
  ];
  if (queryNgrams.length === 0 || index.documentCount === 0) return [];

  const queryCounts = countFrequencies(queryNgrams);
  const queryVector = new Map<string, number>();
  for (const [term, tf] of queryCounts.entries()) {
    const termIdf = index.idf.get(term);
    if (termIdf === undefined) continue;
    queryVector.set(term, (1 + Math.log(tf)) * termIdf);
  }
  const queryNorm = computeNorm(queryVector);
  if (queryNorm === 0) return [];

  const bestByDishId = new Map<number, DishMatchCandidate>();
  for (const entry of index.entries) {
    const rawScore = cosineSimilarity(queryVector, queryNorm, entry.vector, entry.norm);
    if (rawScore <= 0) continue;
    const score = Math.round(rawScore * 1000) / 1000;
    const prev = bestByDishId.get(entry.dish.id);
    if (!prev || score > prev.score) {
      bestByDishId.set(entry.dish.id, {
        dish: entry.dish,
        score,
        matchedField: entry.field,
      });
    }
  }

  return Array.from(bestByDishId.values())
    .sort((a, b) => b.score - a.score || a.dish.id - b.dish.id)
    .slice(0, maxCandidates);
}
