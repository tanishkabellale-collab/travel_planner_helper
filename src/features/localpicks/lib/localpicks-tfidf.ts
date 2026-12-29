import type { LocalPickExperienceInput } from "@/features/localpicks/types";

const STOPWORDS = new Set<string>([
  "the",
  "and",
  "for",
  "with",
  "from",
  "near",
  "into",
  "that",
  "this",
  "are",
  "was",
  "were",
  "has",
  "have",
  "been",
  "also",
  "its",
  "their",
  "known",
  "located",
  "along",
  "over",
  "above",
  "around",
  "only",
  "not",
  "of",
  "in",
  "on",
  "at",
  "to",
  "by",
  "an",
  "as",
  "is",
  "or",
  // Common conversational / travel-query filler words
  "where",
  "what",
  "which",
  "when",
  "who",
  "why",
  "how",
  "can",
  "could",
  "would",
  "should",
  "want",
  "need",
  "looking",
  "show",
  "find",
  "see",
  "visit",
  "place",
  "places",
  "trip",
  "trips",
  "tour",
  "tours",
  "travel",
  "traveler",
  "traveller",
  "best",
  "good",
  "great",
  "top",
  "very",
  "really",
  "some",
  "any",
  "more",
  "just",
  "like",
  "about",
  "please",
  "help",
  "one",
  "india",
  "indian",
]);

/**
 * Default minimum TF-IDF similarity threshold (0-100 scale) and minimum query-term
 * coverage for longer queries (>= 4 meaningful tokens). Tuned empirically via the
 * 36-query six-state evaluation suite in localpicks-tfidf.test.ts.
 */
export const LOCALPICKS_TFIDF_MIN_SCORE = 12;
export const LOCALPICKS_TFIDF_MIN_COVERAGE_LONG = 0.34;

export interface TfIdfDocumentVector {
  id: number;
  vector: Map<string, number>;
  norm: number;
}

export interface TfIdfIndex {
  documentCount: number;
  idf: Map<string, number>;
  documents: Map<number, TfIdfDocumentVector>;
}

export interface TfIdfQueryScore {
  /** Cosine similarity scaled to [0, 100], rounded to 2 decimals. */
  score: number;
  /** Number of unique meaningful query tokens present in the document. */
  matchedTerms: number;
  /** Total number of unique meaningful tokens in the query. */
  queryTermCount: number;
  /** matchedTerms / max(queryTermCount, 1), in [0, 1]. */
  coverage: number;
  /** True when the match clears both score and long-query coverage gates. */
  passesThreshold: boolean;
}

export interface TfIdfThresholdOptions {
  minScore?: number;
  minCoverageLong?: number;
}

/**
 * Conservative plural normalizer designed for travel search terms.
 * Handles common plurals (forts -> fort, beaches -> beach, caves -> cave,
 * sanctuaries -> sanctuary) while avoiding aggressive suffix stripping that
 * would corrupt proper names (e.g. Manas, Kailas, Madras, Pass).
 */
export function normalizePluralToken(token: string): string {
  if (token.length <= 3) return token;

  // Protect proper names and singular words ending in ss, us, is, as, os.
  if (/(ss|us|is|as|os)$/.test(token)) {
    return token;
  }

  // -ies -> -y (e.g. sanctuaries -> sanctuary, galleries -> gallery, valleys stays valley)
  if (token.length > 4 && token.endsWith("ies")) {
    return `${token.slice(0, -3)}y`;
  }

  // -(ch|sh|x|z)es -> strip "es" (e.g. beaches -> beach, churches -> church)
  if (token.length > 4 && /(ch|sh|x|z)es$/.test(token)) {
    return token.slice(0, -2);
  }

  // Simple trailing -s (e.g. forts -> fort, caves -> cave, temples -> temple)
  if (token.endsWith("s")) {
    return token.slice(0, -1);
  }

  return token;
}

/**
 * Normalizes and tokenizes text into meaningful lowercase terms.
 * Drops punctuation, single-character tokens, common stopwords, and applies
 * conservative plural normalization.
 */
export function tokenizeText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/[^a-z0-9\s]/g, " ");

  const tokens: string[] = [];
  for (const raw of cleaned.split(/\s+/)) {
    if (raw.length <= 1) continue;
    if (STOPWORDS.has(raw)) continue;
    const normalized = normalizePluralToken(raw);
    if (normalized.length <= 1 || STOPWORDS.has(normalized)) continue;
    tokens.push(normalized);
  }
  return tokens;
}

/**
 * Builds the searchable content-based document text for a LocalPicks experience
 * using the five core metadata fields: title, description, category, district, and state.
 * Title is weighted 2x so exact landmark/experience names rank strongly above incidental mentions.
 */
export function buildLocalPickDocumentText(exp: LocalPickExperienceInput): string {
  const stateLabel = (exp.state ?? "").replaceAll("-", " ");
  return [exp.title, exp.title, exp.category.name, exp.district ?? "", stateLabel, exp.description]
    .filter((part) => part.trim().length > 0)
    .join(" ");
}

function computeTermFrequencies(tokens: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
}

function computeVectorNorm(vector: ReadonlyMap<string, number>): number {
  let sumSq = 0;
  for (const weight of vector.values()) {
    sumSq += weight * weight;
  }
  return Math.sqrt(sumSq);
}

/**
 * Builds a deterministic smoothed TF-IDF index over a corpus of LocalPicks experiences.
 * Uses sublinear TF (1 + ln(tf)) and smoothed IDF (ln((N + 1) / (df + 1)) + 1).
 */
export function buildTfIdfIndex(experiences: readonly LocalPickExperienceInput[]): TfIdfIndex {
  const documentCount = experiences.length;
  const docTermCounts = new Map<number, Map<string, number>>();
  const documentFrequency = new Map<string, number>();

  for (const exp of experiences) {
    const tokens = tokenizeText(buildLocalPickDocumentText(exp));
    const counts = computeTermFrequencies(tokens);
    docTermCounts.set(exp.id, counts);

    for (const term of counts.keys()) {
      documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
    }
  }

  const idf = new Map<string, number>();
  for (const [term, df] of documentFrequency.entries()) {
    idf.set(term, Math.log((documentCount + 1) / (df + 1)) + 1);
  }

  const documents = new Map<number, TfIdfDocumentVector>();
  for (const [id, counts] of docTermCounts.entries()) {
    const vector = new Map<string, number>();
    for (const [term, tf] of counts.entries()) {
      const termIdf = idf.get(term);
      if (termIdf === undefined) continue;
      vector.set(term, (1 + Math.log(tf)) * termIdf);
    }
    const norm = computeVectorNorm(vector);
    documents.set(id, { id, vector, norm });
  }

  return { documentCount, idf, documents };
}

/**
 * Computes cosine similarity between two sparse vectors in [0, 1].
 * Safely returns 0 for empty or zero-norm vectors (never NaN).
 */
export function computeCosineSimilarity(
  vecA: ReadonlyMap<string, number>,
  normA: number,
  vecB: ReadonlyMap<string, number>,
  normB: number,
): number {
  if (normA === 0 || normB === 0 || vecA.size === 0 || vecB.size === 0) {
    return 0;
  }

  const [smaller, larger] = vecA.size <= vecB.size ? [vecA, vecB] : [vecB, vecA];
  let dot = 0;
  for (const [term, weightA] of smaller.entries()) {
    const weightB = larger.get(term);
    if (weightB !== undefined) {
      dot += weightA * weightB;
    }
  }

  const similarity = dot / (normA * normB);
  if (!Number.isFinite(similarity)) return 0;
  return Math.max(0, Math.min(1, similarity));
}

/**
 * Evaluates whether a scored TF-IDF match clears relevance and noisy-query gates.
 * - Single-term and short queries (1-3 meaningful tokens) only need minScore.
 * - Longer queries (>= 4 meaningful tokens) must also match at least minCoverageLong
 *   of the unique query tokens, preventing 1-word spam false positives.
 */
export function passesTfIdfThreshold(
  score: number,
  matchedTerms: number,
  queryTermCount: number,
  options: TfIdfThresholdOptions = {},
): boolean {
  const minScore = options.minScore ?? LOCALPICKS_TFIDF_MIN_SCORE;
  const minCoverageLong = options.minCoverageLong ?? LOCALPICKS_TFIDF_MIN_COVERAGE_LONG;
  if (score <= 0 || matchedTerms <= 0 || queryTermCount <= 0) return false;
  if (score < minScore) return false;
  const coverage = matchedTerms / queryTermCount;
  if (queryTermCount >= 4 && coverage < minCoverageLong) return false;
  return true;
}

/**
 * Scores a free-text query against a prebuilt TF-IDF index and returns detailed
 * similarity + term coverage diagnostics keyed by experience ID.
 */
export function scoreQueryDetailsAgainstIndex(
  query: string,
  index: TfIdfIndex,
  options: TfIdfThresholdOptions = {},
): Map<number, TfIdfQueryScore> {
  const results = new Map<number, TfIdfQueryScore>();
  const queryTokens = tokenizeText(query);
  const queryCounts = computeTermFrequencies(queryTokens);
  const queryTermCount = queryCounts.size;

  if (queryTermCount === 0 || index.documentCount === 0) {
    for (const id of index.documents.keys()) {
      results.set(id, {
        score: 0,
        matchedTerms: 0,
        queryTermCount,
        coverage: 0,
        passesThreshold: false,
      });
    }
    return results;
  }

  const queryVector = new Map<string, number>();
  for (const [term, tf] of queryCounts.entries()) {
    const termIdf = index.idf.get(term);
    if (termIdf === undefined) continue;
    queryVector.set(term, (1 + Math.log(tf)) * termIdf);
  }

  const queryNorm = computeVectorNorm(queryVector);
  for (const [id, doc] of index.documents.entries()) {
    let matchedTerms = 0;
    for (const term of queryCounts.keys()) {
      if (doc.vector.has(term)) {
        matchedTerms += 1;
      }
    }

    const cosine = computeCosineSimilarity(queryVector, queryNorm, doc.vector, doc.norm);
    const score = Math.round((cosine * 100 + Number.EPSILON) * 100) / 100;
    const coverage = matchedTerms / queryTermCount;

    results.set(id, {
      score,
      matchedTerms,
      queryTermCount,
      coverage,
      passesThreshold: passesTfIdfThreshold(score, matchedTerms, queryTermCount, options),
    });
  }

  return results;
}

/**
 * Scores a free-text query against a prebuilt TF-IDF index and returns
 * similarity scores scaled to [0, 100] keyed by experience ID.
 * Unknown terms and empty queries gracefully score 0 without NaN.
 */
export function scoreQueryAgainstIndex(query: string, index: TfIdfIndex): Map<number, number> {
  const details = scoreQueryDetailsAgainstIndex(query, index);
  const scores = new Map<number, number>();
  for (const [id, detail] of details.entries()) {
    scores.set(id, detail.score);
  }
  return scores;
}

/**
 * Computes Precision@K for binary relevance judgments.
 */
export function computePrecisionAtK(
  rankedSlugs: readonly string[],
  relevantSlugs: ReadonlySet<string>,
  k: number,
): number {
  if (k <= 0) return 0;
  const topK = rankedSlugs.slice(0, k);
  let hits = 0;
  for (const slug of topK) {
    if (relevantSlugs.has(slug)) hits += 1;
  }
  return hits / k;
}

/**
 * Computes Recall@K for binary relevance judgments.
 */
export function computeRecallAtK(
  rankedSlugs: readonly string[],
  relevantSlugs: ReadonlySet<string>,
  k: number,
): number {
  if (k <= 0 || relevantSlugs.size === 0) return 0;
  const topK = rankedSlugs.slice(0, k);
  let hits = 0;
  for (const slug of topK) {
    if (relevantSlugs.has(slug)) hits += 1;
  }
  return hits / relevantSlugs.size;
}

/**
 * Computes NDCG@K (Normalized Discounted Cumulative Gain) for binary relevance judgments.
 */
export function computeNdcgAtK(
  rankedSlugs: readonly string[],
  relevantSlugs: ReadonlySet<string>,
  k: number,
): number {
  if (k <= 0 || relevantSlugs.size === 0) return 0;
  const topK = rankedSlugs.slice(0, k);

  let dcg = 0;
  for (let i = 0; i < topK.length; i += 1) {
    const slug = topK[i];
    if (slug !== undefined && relevantSlugs.has(slug)) {
      dcg += 1 / Math.log2(i + 2);
    }
  }

  const idealHits = Math.min(k, relevantSlugs.size);
  let idcg = 0;
  for (let i = 0; i < idealHits; i += 1) {
    idcg += 1 / Math.log2(i + 2);
  }

  return idcg === 0 ? 0 : dcg / idcg;
}
