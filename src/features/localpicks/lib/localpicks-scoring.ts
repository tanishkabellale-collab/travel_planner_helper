import {
  LOCALPICKS_CROWD_TTL_DAYS,
  LOCALPICKS_CULTURAL_TAG_NAMES,
  LOCALPICKS_DEMO_CLOCK_ISO,
  LOCALPICKS_HOST_RECENT_DAYS,
  LOCALPICKS_LOW_REVIEW_VOLUME_THRESHOLD,
  LOCALPICKS_SCORE_DISCLAIMER,
  LOCALPICKS_SCORE_WEIGHTS,
  LOCALPICKS_SELF_REPORTED_REVIEW_DISCLAIMER,
} from "@/features/localpicks/lib/localpicks-constants";
import {
  buildTfIdfIndex,
  scoreQueryDetailsAgainstIndex,
  type TfIdfQueryScore,
} from "@/features/localpicks/lib/localpicks-tfidf";
import type {
  LocalPickCrowdLevel,
  LocalPickCrowdObservation,
  LocalPickEffectiveCrowd,
  LocalPickExperienceInput,
  LocalPickHostVerification,
  LocalPickPublicExperience,
  LocalPickReview,
  LocalPickReviewSummary,
  LocalPickScoreBreakdown,
  LocalPickSearchFilters,
  LocalPickVerificationState,
} from "@/features/localpicks/types";

const EARTH_RADIUS_KM = 6371;
const MS_PER_DAY = 86_400_000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function roundScore(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function calculateHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.asin(Math.min(1, Math.sqrt(a)));
  return EARTH_RADIUS_KM * c;
}

export interface EvaluatedVerification {
  state: LocalPickVerificationState;
  verifiedRecently: boolean;
  verifiedAt: string | null;
  expiresAt: string | null;
  evidenceType: string | null;
  label: string;
}

/**
 * Computes current host verification state against an explicit evaluation timestamp.
 * Expired or unapproved records never receive a verified badge.
 */
export function evaluateHostVerification(
  verification: LocalPickHostVerification | null,
  asOfIso: string = LOCALPICKS_DEMO_CLOCK_ISO,
): EvaluatedVerification {
  if (!verification?.isPublished) {
    return {
      state: "unverified",
      verifiedRecently: false,
      verifiedAt: null,
      expiresAt: null,
      evidenceType: null,
      label: "Unverified",
    };
  }

  const asOfMs = Date.parse(asOfIso);
  const verifiedMs = Date.parse(verification.verifiedAt);
  const expiresMs = Date.parse(verification.expiresAt);

  if (!Number.isFinite(asOfMs) || !Number.isFinite(verifiedMs) || !Number.isFinite(expiresMs)) {
    return {
      state: "unverified",
      verifiedRecently: false,
      verifiedAt: null,
      expiresAt: null,
      evidenceType: verification.evidenceType,
      label: "Unverified",
    };
  }

  if (verification.status === "approved" && verifiedMs <= asOfMs && expiresMs > asOfMs) {
    const recentCutoffMs = asOfMs - LOCALPICKS_HOST_RECENT_DAYS * MS_PER_DAY;
    return {
      state: "verified",
      verifiedRecently: verifiedMs > recentCutoffMs,
      verifiedAt: verification.verifiedAt,
      expiresAt: verification.expiresAt,
      evidenceType: verification.evidenceType,
      label: verification.isDemo ? "Verified (Demo)" : "Verified",
    };
  }

  if (verification.status === "approved" && expiresMs <= asOfMs) {
    return {
      state: "outdated",
      verifiedRecently: false,
      verifiedAt: verification.verifiedAt,
      expiresAt: verification.expiresAt,
      evidenceType: verification.evidenceType,
      label: "Outdated (Expired)",
    };
  }

  return {
    state: "unverified",
    verifiedRecently: false,
    verifiedAt: verification.verifiedAt,
    expiresAt: verification.expiresAt,
    evidenceType: verification.evidenceType,
    label: "Unverified",
  };
}

export interface EvaluatedCrowd {
  level: LocalPickEffectiveCrowd;
  observedAt: string | null;
  expiresAt: string | null;
}

/**
 * Selects the latest valid published crowd observation within the 30-day window.
 * Stale, expired, or future observations are ignored, surfacing "unknown".
 */
export function evaluateCrowdObservation(
  observations: readonly LocalPickCrowdObservation[],
  asOfIso: string = LOCALPICKS_DEMO_CLOCK_ISO,
): EvaluatedCrowd {
  const asOfMs = Date.parse(asOfIso);
  if (!Number.isFinite(asOfMs)) {
    return { level: "unknown", observedAt: null, expiresAt: null };
  }

  const cutoffMs = asOfMs - LOCALPICKS_CROWD_TTL_DAYS * MS_PER_DAY;
  let best: LocalPickCrowdObservation | null = null;
  let bestMs = -Infinity;

  for (const obs of observations) {
    if (!obs.isPublished) continue;
    const observedMs = Date.parse(obs.observedAt);
    const expiresMs = Date.parse(obs.expiresAt);
    if (!Number.isFinite(observedMs) || !Number.isFinite(expiresMs)) continue;
    if (observedMs > asOfMs || observedMs <= cutoffMs || expiresMs <= asOfMs) continue;

    if (!best || observedMs > bestMs || (observedMs === bestMs && obs.id > best.id)) {
      best = obs;
      bestMs = observedMs;
    }
  }

  if (!best) {
    return { level: "unknown", observedAt: null, expiresAt: null };
  }

  return {
    level: best.level,
    observedAt: best.observedAt,
    expiresAt: best.expiresAt,
  };
}

export function summarizeLocalPickReviews(
  reviews: readonly LocalPickReview[],
): LocalPickReviewSummary {
  const published = reviews.filter((r) => r.isPublished);
  const totalCount = published.length;
  const localCount = published.filter((r) => r.reviewerType === "local").length;
  const visitorCount = published.filter((r) => r.reviewerType === "visitor").length;
  const averageRating =
    totalCount > 0
      ? roundScore(published.reduce((sum, r) => sum + r.rating, 0) / totalCount)
      : null;

  return {
    totalCount,
    localCount,
    visitorCount,
    averageRating,
    lowVolumeNote:
      totalCount < LOCALPICKS_LOW_REVIEW_VOLUME_THRESHOLD
        ? `Low review volume (${totalCount}): avoid treating small sample counts as proof of authenticity.`
        : null,
    selfReportedDisclaimer: LOCALPICKS_SELF_REPORTED_REVIEW_DISCLAIMER,
  };
}

function computeInternalDistanceKm(
  exp: LocalPickExperienceInput,
  originLat: number,
  originLng: number,
): number {
  if (
    !exp.sensitive &&
    typeof exp.precomputedDistanceMeters === "number" &&
    Number.isFinite(exp.precomputedDistanceMeters) &&
    exp.precomputedDistanceMeters >= 0
  ) {
    return exp.precomputedDistanceMeters / 1000;
  }

  // Sensitive listings always evaluate distance against generalized area centroids.
  const targetLat = exp.sensitive
    ? exp.areaCentroidLatitude
    : (exp.publicLatitude ?? exp.areaCentroidLatitude);
  const targetLng = exp.sensitive
    ? exp.areaCentroidLongitude
    : (exp.publicLongitude ?? exp.areaCentroidLongitude);

  return calculateHaversineKm(originLat, originLng, targetLat, targetLng);
}

function scoreCrowdPreference(
  crowdLevel: LocalPickEffectiveCrowd,
  preference: LocalPickCrowdLevel,
): number | null {
  if (crowdLevel === "unknown") return null;
  if (crowdLevel === preference) return 100;
  if (crowdLevel === "moderate" || preference === "moderate") return 50;
  return 0;
}

export function buildLocalPickReason(params: {
  matchedTagCount: number;
  selectedTagCount: number;
  crowdLevel: LocalPickEffectiveCrowd;
  verificationState: LocalPickVerificationState;
  sensitive: boolean;
}): string {
  const { matchedTagCount, selectedTagCount, crowdLevel, verificationState, sensitive } = params;
  const verificationPhrase =
    verificationState === "verified"
      ? "host verification current"
      : verificationState === "outdated"
        ? "host verification outdated"
        : "host verification not current";

  const crowdPhrase =
    crowdLevel === "unknown" ? "crowd: unknown (weights renormalized)" : `crowd: ${crowdLevel}`;

  const base = `Matches ${matchedTagCount} of ${selectedTagCount} selected tags; ${crowdPhrase}; ${verificationPhrase}`;
  return sensitive ? `${base}; generalized area only` : base;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholeWord(haystack: string, needle: string): boolean {
  const pattern = new RegExp(`\\b${escapeRegex(needle)}\\b`, "i");
  return pattern.test(haystack);
}

function matchesSearchQuery(exp: LocalPickExperienceInput, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (containsWholeWord(exp.title, q)) return true;
  if (containsWholeWord(exp.description, q)) return true;
  if (containsWholeWord(exp.area, q)) return true;
  if (containsWholeWord(exp.category.name, q)) return true;
  if (containsWholeWord(exp.host.displayName, q)) return true;
  return exp.tags.some((t) => containsWholeWord(t.name, q));
}

function passesNonQueryHardFilters(params: {
  exp: LocalPickExperienceInput;
  filters: LocalPickSearchFilters;
  verificationState: LocalPickVerificationState;
  dataStatus: string;
  internalDistanceKm: number;
}): boolean {
  const { exp, filters, verificationState, dataStatus, internalDistanceKm } = params;
  const passesStatus = exp.status === "approved" && exp.isPublished;
  const passesState = !filters.state || filters.state === "all" || exp.state === filters.state;
  const passesDataset =
    !filters.dataset ||
    filters.dataset === "all" ||
    (filters.dataset === "official"
      ? dataStatus === "verified" && !exp.isDemo && !exp.isSynthetic
      : dataStatus === "demo" || exp.isDemo || exp.isSynthetic);
  const passesBudget =
    filters.maxBudgetInr === null || (exp.costInr !== null && exp.costInr <= filters.maxBudgetInr);
  const passesDuration =
    filters.maxDurationMin === null ||
    (exp.durationMin !== null && exp.durationMin <= filters.maxDurationMin);
  const passesVerifiedOnly =
    !filters.verifiedOnly || verificationState === "verified" || dataStatus === "verified";
  const passesArea =
    filters.area === "all" || exp.area.toLowerCase() === filters.area.toLowerCase();
  const passesCategory =
    filters.categorySlug === "all" ||
    exp.category.slug.toLowerCase() === filters.categorySlug.toLowerCase();
  const passesRadius =
    filters.radiusMeters === null || internalDistanceKm * 1000 <= filters.radiusMeters;

  return (
    passesStatus &&
    passesState &&
    passesDataset &&
    passesBudget &&
    passesDuration &&
    passesVerifiedOnly &&
    passesArea &&
    passesCategory &&
    passesRadius
  );
}

export function scoreAndProjectExperience(
  exp: LocalPickExperienceInput,
  filters: LocalPickSearchFilters,
  tfidfInput?: number | TfIdfQueryScore | null,
): {
  passedHardFilters: boolean;
  internalDistanceKm: number;
  projected: LocalPickPublicExperience;
} {
  const verification = evaluateHostVerification(exp.verification, filters.asOf);
  const crowd = evaluateCrowdObservation(exp.crowdObservations, filters.asOf);
  const reviewSummary = summarizeLocalPickReviews(exp.reviews);
  const internalDistanceKm = computeInternalDistanceKm(exp, filters.originLat, filters.originLng);

  const dataStatus = exp.dataStatus ?? (exp.isDemo || exp.isSynthetic ? "demo" : "unverified");
  const sourceType = exp.sourceType ?? (exp.isDemo || exp.isSynthetic ? "demo" : "partner");

  const hasQuery = filters.query.trim().length > 0;
  const tfidfDetail: TfIdfQueryScore | null =
    typeof tfidfInput === "number"
      ? Number.isFinite(tfidfInput)
        ? {
            score: tfidfInput,
            matchedTerms: tfidfInput > 0 ? 1 : 0,
            queryTermCount: 1,
            coverage: tfidfInput > 0 ? 1 : 0,
            passesThreshold: tfidfInput > 0,
          }
        : null
      : (tfidfInput ?? null);
  const hasTfIdfScore = hasQuery && tfidfDetail !== null && Number.isFinite(tfidfDetail.score);

  const passesNonQuery = passesNonQueryHardFilters({
    exp,
    filters,
    verificationState: verification.state,
    dataStatus,
    internalDistanceKm,
  });

  const wholeWordMatch = matchesSearchQuery(exp, filters.query);
  const passesQuery = hasQuery
    ? hasTfIdfScore
      ? tfidfDetail.passesThreshold || (wholeWordMatch && tfidfDetail.score === 0)
      : wholeWordMatch
    : true;

  const passedHardFilters = passesNonQuery && passesQuery;

  const culturalCount = exp.tags.filter(
    (tag) => tag.isCultural || LOCALPICKS_CULTURAL_TAG_NAMES.has(tag.name),
  ).length;
  const selectedTagSet = new Set(filters.selectedTagIds);
  const matchedTagCount = exp.tags.filter((tag) => selectedTagSet.has(tag.id)).length;
  const wantedCount = filters.selectedTagIds.length;

  const authenticityRaw =
    15 * culturalCount +
    (40 * reviewSummary.localCount) / Math.max(reviewSummary.totalCount, 1) -
    (crowd.level === "high" ? 15 : 0);
  const authenticity = roundScore(clampScore(authenticityRaw));

  const tagInterestMatch = wantedCount === 0 ? 50 : (100 * matchedTagCount) / wantedCount;
  const interestMatch = roundScore(
    hasTfIdfScore
      ? wantedCount === 0
        ? clampScore(tfidfDetail.score)
        : clampScore(0.5 * tagInterestMatch + 0.5 * clampScore(tfidfDetail.score))
      : tagInterestMatch,
  );
  const crowdScore = scoreCrowdPreference(crowd.level, filters.crowdPreference);

  const hostCredibility = roundScore(
    verification.state === "verified"
      ? 70 +
          (20 * Math.min(reviewSummary.totalCount, 10)) / 10 +
          (verification.verifiedRecently ? 10 : 0)
      : 0,
  );

  const budgetMatch = roundScore(
    filters.maxBudgetInr === null || filters.maxBudgetInr === 0
      ? 100
      : exp.costInr === null
        ? 50
        : Math.max(0, 100 - (50 * exp.costInr) / filters.maxBudgetInr),
  );

  const distanceScore = roundScore(Math.max(0, 100 - 5 * internalDistanceKm));

  const crowdRenormalized = crowdScore === null;
  const weightDenominator: 0.85 | 1 = crowdRenormalized ? 0.85 : 1;
  const weightedNumerator =
    LOCALPICKS_SCORE_WEIGHTS.authenticity * authenticity +
    LOCALPICKS_SCORE_WEIGHTS.interestMatch * interestMatch +
    LOCALPICKS_SCORE_WEIGHTS.crowdPreference * (crowdScore ?? 0) +
    LOCALPICKS_SCORE_WEIGHTS.hostCredibility * hostCredibility +
    LOCALPICKS_SCORE_WEIGHTS.budgetMatch * budgetMatch +
    LOCALPICKS_SCORE_WEIGHTS.distance * distanceScore;

  const totalScore = roundScore(weightedNumerator / weightDenominator);

  const score: LocalPickScoreBreakdown = {
    authenticity,
    interestMatch,
    crowdScore,
    hostCredibility,
    budgetMatch,
    distanceScore,
    weightDenominator,
    crowdRenormalized,
    totalScore,
    disclaimer: LOCALPICKS_SCORE_DISCLAIMER,
  };

  const reason = buildLocalPickReason({
    matchedTagCount,
    selectedTagCount: wantedCount,
    crowdLevel: crowd.level,
    verificationState: verification.state,
    sensitive: exp.sensitive,
  });

  // Sensitive-location redaction: exact coords and exact distance are ALWAYS nulled.
  const publicLatitude = exp.sensitive ? null : exp.publicLatitude;
  const publicLongitude = exp.sensitive ? null : exp.publicLongitude;
  const distanceKm = exp.sensitive ? null : roundScore(internalDistanceKm);

  const provenance =
    dataStatus === "verified" && !exp.isDemo && !exp.isSynthetic
      ? "verified"
      : exp.isDemo || exp.isSynthetic
        ? "simulated"
        : "community-reported";

  const projected: LocalPickPublicExperience = {
    id: exp.id,
    slug: exp.slug,
    title: exp.title,
    description: exp.description,
    area: exp.area,
    city: exp.city,
    state: exp.state ?? null,
    district: exp.district ?? null,
    address: exp.address ?? null,
    sensitive: exp.sensitive,
    publicLatitude,
    publicLongitude,
    areaCentroidLatitude: exp.areaCentroidLatitude,
    areaCentroidLongitude: exp.areaCentroidLongitude,
    coordinateDisclosure: exp.sensitive ? "generalized_area_only" : "public_meeting_point",
    distanceKm,
    costInr: exp.costInr,
    costIncludes: exp.costIncludes,
    durationMin: exp.durationMin,
    capacity: exp.capacity,
    offPeak: exp.offPeak,
    publicMeeting: exp.publicMeeting,
    officialWebsite: exp.officialWebsite ?? null,
    openingHours: exp.openingHours ?? null,
    imageUrl: exp.imageUrl ?? null,
    sourceName: exp.sourceName ?? null,
    sourceUrl: exp.sourceUrl ?? null,
    sourceType,
    verifiedAt: exp.verifiedAt ?? null,
    dataStatus,
    category: exp.category,
    tags: [...exp.tags],
    host: {
      id: exp.host.id,
      slug: exp.host.slug,
      displayName: exp.host.displayName,
      bio: exp.host.bio,
      homeArea: exp.host.homeArea,
    },
    verificationState: verification.state,
    verificationLabel: verification.label,
    verificationEvidenceType: verification.evidenceType,
    verificationVerifiedAt: verification.verifiedAt,
    verificationExpiresAt: verification.expiresAt,
    crowdLevel: crowd.level,
    crowdObservedAt: crowd.observedAt,
    crowdExpiresAt: crowd.expiresAt,
    reviewSummary,
    score,
    reason,
    isSynthetic: exp.isSynthetic,
    isDemo: exp.isDemo,
    provenance,
    provenanceMeta: {
      provenance,
      source:
        exp.sourceName ?? (exp.isSynthetic ? "synthetic_demo_catalog" : "community_host_catalog"),
      ...((exp.verifiedAt ?? verification.verifiedAt)
        ? { verifiedAt: exp.verifiedAt ?? verification.verifiedAt ?? undefined }
        : {}),
      notes: exp.isDemo
        ? "Synthetic demo record; host, crowd observations, and scores are illustrative only."
        : dataStatus === "verified"
          ? "Official public attraction data. Ticket prices, timings, and availability not explicitly published remain null."
          : undefined,
    },
  };

  return { passedHardFilters, internalDistanceKm, projected };
}

/**
 * Applies hard filters before deterministic weighted scoring and sorts stably by
 * descending score, breaking exact ties by ascending experience ID.
 */
export function rankLocalPickExperiences(
  experiences: readonly LocalPickExperienceInput[],
  filters: LocalPickSearchFilters,
): LocalPickPublicExperience[] {
  // Build the TF-IDF index strictly over candidates that pass all non-query hard
  // filters (status, state, dataset, budget, duration, verification, area, category, radius).
  const candidatePool: LocalPickExperienceInput[] = [];
  for (const exp of experiences) {
    const verification = evaluateHostVerification(exp.verification, filters.asOf);
    const dataStatus = exp.dataStatus ?? (exp.isDemo || exp.isSynthetic ? "demo" : "unverified");
    const internalDistanceKm = computeInternalDistanceKm(exp, filters.originLat, filters.originLng);
    if (
      passesNonQueryHardFilters({
        exp,
        filters,
        verificationState: verification.state,
        dataStatus,
        internalDistanceKm,
      })
    ) {
      candidatePool.push(exp);
    }
  }

  const hasQuery = filters.query.trim().length > 0;
  const tfidfDetails = hasQuery
    ? scoreQueryDetailsAgainstIndex(filters.query, buildTfIdfIndex(candidatePool))
    : null;

  const ranked: LocalPickPublicExperience[] = [];
  for (const exp of candidatePool) {
    const detail = tfidfDetails ? (tfidfDetails.get(exp.id) ?? null) : null;
    const { passedHardFilters, projected } = scoreAndProjectExperience(exp, filters, detail);
    if (passedHardFilters) {
      ranked.push(projected);
    }
  }

  ranked.sort((a, b) => b.score.totalScore - a.score.totalScore || a.id - b.id);
  return ranked;
}
