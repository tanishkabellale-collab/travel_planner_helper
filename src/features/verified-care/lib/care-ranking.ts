import type {
  CareAvailabilitySlot,
  CareProvider,
  CareRankingResult,
  CareScoreComponent,
  CareSearchFilters,
  CareSearchResponse,
  RankedCareProvider,
} from "../types";
import { evaluateBudgetStatus, formatInrAmount } from "./care-pricing";

export const CARE_PROTOTYPE_WEIGHTS = {
  credential: 35,
  distance: 25,
  affordability: 20,
  availability: 15,
  reviewConfidence: 5,
} as const;

export const RANKING_DISCLAIMER =
  "Prototype weighted score (Credential 35%, Distance 25%, Affordability 20%, Availability 15%, Review confidence 5%) for demo discovery sorting only—not a measure of clinical quality.";

const BAYESIAN_PRIOR_MEAN = 3.5;
const BAYESIAN_PRIOR_COUNT = 5;
const AFFORDABILITY_FLOOR_INR = 400;
const AFFORDABILITY_CEILING_INR = 1700;

export function computeHaversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return Math.round(earthRadiusKm * c * 100) / 100;
}

export function computeBayesianReviewConfidence(ratings: readonly number[]): {
  count: number;
  averageRating: number | null;
  bayesianScore: number;
} {
  const count = ratings.length;
  if (count === 0) {
    return { count: 0, averageRating: null, bayesianScore: 0 };
  }
  const sum = ratings.reduce((acc, r) => acc + r, 0);
  const averageRating = Math.round((sum / count) * 100) / 100;
  // Shrink toward prior mean so 1-2 reviews do not dominate higher-sample confidence.
  const damped =
    (BAYESIAN_PRIOR_COUNT * BAYESIAN_PRIOR_MEAN + sum) / (BAYESIAN_PRIOR_COUNT + count);
  const normalized = Math.max(0, Math.min(100, ((damped - 1) / 4) * 100));
  return {
    count,
    averageRating,
    bayesianScore: Math.round(normalized * 10) / 10,
  };
}

function slotMatchesRequest(
  slot: CareAvailabilitySlot,
  filters: Pick<CareSearchFilters, "dayOffset" | "timeSlot">,
): boolean {
  if (!slot.available) {
    return false;
  }
  if (filters.dayOffset !== "any" && String(slot.dayOffset) !== filters.dayOffset) {
    return false;
  }
  if (filters.timeSlot !== "any" && slot.timeLocal !== filters.timeSlot) {
    return false;
  }
  return true;
}

function scoreCredential(provider: CareProvider): CareScoreComponent {
  let normalizedScore = 0;
  let detail = "Unverified profile";

  switch (provider.verification.effectiveStatus) {
    case "simulated_verified":
      normalizedScore = provider.verification.isVerifiedBadgeAllowed ? 100 : 0;
      detail = provider.verification.isVerifiedBadgeAllowed
        ? "Simulated verified evidence"
        : "Unmatched evidence";
      break;
    case "pending":
      normalizedScore = 45;
      detail = "Pending verification review";
      break;
    case "expired":
      normalizedScore = 15;
      detail = "Expired evidence — recheck required";
      break;
    default:
      normalizedScore = 0;
      detail = "No verification evidence";
  }

  return {
    key: "credential",
    label: "Credential Evidence",
    weightPercent: CARE_PROTOTYPE_WEIGHTS.credential,
    normalizedScore,
    weightedContribution: Math.round(normalizedScore * 0.35 * 10) / 10,
    detail,
  };
}

function scoreDistance(
  distanceKm: number,
  radius: CareSearchFilters["radius"],
): CareScoreComponent {
  const effectiveCapKm = radius === "all" ? 25 : Number(radius);
  const ratio = Math.max(0, Math.min(1, 1 - distanceKm / Math.max(1, effectiveCapKm)));
  const normalizedScore = Math.round(ratio * 1000) / 10;

  return {
    key: "distance",
    label: "Distance",
    weightPercent: CARE_PROTOTYPE_WEIGHTS.distance,
    normalizedScore,
    weightedContribution: Math.round(normalizedScore * 0.25 * 10) / 10,
    detail: `${distanceKm.toFixed(1)} km from selected location`,
  };
}

function scoreAffordability(
  provider: CareProvider,
  maxBudgetInr: number | null,
): CareScoreComponent {
  const total = provider.fees.estimatedTotalInr;
  if (total === null || !provider.fees.isTotalComplete) {
    return {
      key: "affordability",
      label: "Affordability",
      weightPercent: CARE_PROTOTYPE_WEIGHTS.affordability,
      normalizedScore: 0,
      weightedContribution: 0,
      detail: "Incomplete fee total — excluded from budget credit",
    };
  }

  const ceiling =
    maxBudgetInr !== null
      ? Math.max(maxBudgetInr, AFFORDABILITY_FLOOR_INR + 200)
      : AFFORDABILITY_CEILING_INR;
  const clamped = Math.max(AFFORDABILITY_FLOOR_INR, Math.min(ceiling, total));
  const normalized =
    100 -
    ((clamped - AFFORDABILITY_FLOOR_INR) / Math.max(1, ceiling - AFFORDABILITY_FLOOR_INR)) * 80;
  const normalizedScore = Math.round(Math.max(0, Math.min(100, normalized)) * 10) / 10;

  return {
    key: "affordability",
    label: "Affordability",
    weightPercent: CARE_PROTOTYPE_WEIGHTS.affordability,
    normalizedScore,
    weightedContribution: Math.round(normalizedScore * 0.2 * 10) / 10,
    detail:
      maxBudgetInr !== null
        ? `Estimated ${formatInrAmount(total)} (within INR ${maxBudgetInr} cap)`
        : `Estimated ${formatInrAmount(total)} total`,
  };
}

function scoreAvailability(
  provider: CareProvider,
  filters: Pick<CareSearchFilters, "dayOffset" | "timeSlot">,
): CareScoreComponent {
  const totalSlots = Math.max(1, provider.availability.length);
  const matchingOpen = provider.availability.filter((s) => slotMatchesRequest(s, filters));
  const allOpen = provider.availability.filter((s) => s.available);

  if (matchingOpen.length === 0) {
    return {
      key: "availability",
      label: "Availability",
      weightPercent: CARE_PROTOTYPE_WEIGHTS.availability,
      normalizedScore: 0,
      weightedContribution: 0,
      detail: "No open simulated slots matching filters",
    };
  }

  const hasToday = matchingOpen.some((s) => s.dayOffset === 0);
  const ratioScore = (allOpen.length / totalSlots) * 70;
  const normalizedScore = Math.round(Math.min(100, ratioScore + (hasToday ? 30 : 15)) * 10) / 10;

  return {
    key: "availability",
    label: "Availability",
    weightPercent: CARE_PROTOTYPE_WEIGHTS.availability,
    normalizedScore,
    weightedContribution: Math.round(normalizedScore * 0.15 * 10) / 10,
    detail: `${allOpen.length} open demo slot${allOpen.length === 1 ? "" : "s"}${hasToday ? " (Today open)" : ""}`,
  };
}

function scoreReviewConfidence(provider: CareProvider): CareScoreComponent {
  const { count, averageRating, bayesianScore } = provider.reviews;
  return {
    key: "reviewConfidence",
    label: "Review Confidence",
    weightPercent: CARE_PROTOTYPE_WEIGHTS.reviewConfidence,
    normalizedScore: bayesianScore,
    weightedContribution: Math.round(bayesianScore * 0.05 * 10) / 10,
    detail:
      count > 0 && averageRating !== null
        ? `${averageRating.toFixed(1)}/5 across ${count} synthetic review${count === 1 ? "" : "s"}`
        : "No synthetic reviews",
  };
}

function buildReasons(
  provider: CareProvider,
  components: readonly CareScoreComponent[],
  filters: CareSearchFilters,
): readonly string[] {
  const reasons: string[] = [];
  if (provider.verification.isVerifiedBadgeAllowed) {
    reasons.push("Simulated evidence checked");
  } else if (provider.verification.effectiveStatus === "expired") {
    reasons.push("Evidence expired — recheck required");
  } else if (provider.verification.effectiveStatus === "pending") {
    reasons.push("Evidence pending review");
  } else {
    reasons.push("Unverified record");
  }

  reasons.push(`${provider.distanceKm.toFixed(1)} km away`);

  if (!provider.fees.isTotalComplete) {
    reasons.push("Incomplete fee total (flagged)");
  } else if (filters.maxBudgetInr !== null && provider.budgetStatus === "within_budget") {
    reasons.push(`Within INR ${filters.maxBudgetInr} budget`);
  }

  const availComp = components.find((c) => c.key === "availability");
  if (availComp && availComp.normalizedScore > 0) {
    reasons.push(availComp.detail);
  }

  return reasons;
}

export function rankSingleProvider(
  provider: CareProvider,
  filters: CareSearchFilters,
): Omit<CareRankingResult, "rank"> {
  const credential = scoreCredential(provider);
  const distance = scoreDistance(provider.distanceKm, filters.radius);
  const affordability = scoreAffordability(provider, filters.maxBudgetInr);
  const availability = scoreAvailability(provider, filters);
  const reviewConfidence = scoreReviewConfidence(provider);

  const components = [credential, distance, affordability, availability, reviewConfidence];
  const totalScore =
    Math.round(components.reduce((sum, item) => sum + item.weightedContribution, 0) * 10) / 10;

  return {
    totalScore,
    components,
    reasons: buildReasons(provider, components, filters),
    disclaimer: RANKING_DISCLAIMER,
  };
}

export function filterAndRankCareProviders(
  providers: readonly CareProvider[],
  filters: CareSearchFilters,
): Omit<
  CareSearchResponse,
  "specialties" | "areas" | "spatialEngine" | "demoAnchorDate" | "timezone"
> {
  const query = filters.query.trim().toLowerCase();
  const radiusCapKm = filters.radius === "all" ? null : Number(filters.radius);

  let excludedOverBudgetCount = 0;
  let excludedUnknownFeeCount = 0;

  const eligible: CareProvider[] = [];

  for (const rawProvider of providers) {
    // Recalculate distance from active search origin dynamically
    const distanceKm = computeHaversineKm(
      filters.originLat,
      filters.originLng,
      rawProvider.facility.coordinates.lat,
      rawProvider.facility.coordinates.lng,
    );

    const budgetStatus = evaluateBudgetStatus(rawProvider.fees, filters.maxBudgetInr);

    const provider: CareProvider = {
      ...rawProvider,
      distanceKm,
      budgetStatus,
      facility: {
        ...rawProvider.facility,
        distanceKm,
      },
    };

    // 1. Hard filter: specialty
    if (filters.specialtySlug !== "all" && provider.specialty.slug !== filters.specialtySlug) {
      continue;
    }

    // 2. Hard filter: search query
    if (query) {
      const haystack = [
        provider.name,
        provider.specialty.name,
        provider.facility.name,
        provider.facility.area,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) {
        continue;
      }
    }

    // 3. Hard filter: verification status filter (if chosen)
    if (
      filters.verificationFilter !== "all" &&
      provider.verification.effectiveStatus !== filters.verificationFilter
    ) {
      continue;
    }

    // 4. Hard filter: geographic radius
    if (radiusCapKm !== null && distanceKm > radiusCapKm) {
      continue;
    }

    // 5. Hard filter: requested availability
    const requiresSlotMatch = filters.dayOffset !== "any" || filters.timeSlot !== "any";
    if (requiresSlotMatch) {
      const hasMatchingSlot = provider.availability.some((s) => slotMatchesRequest(s, filters));
      if (!hasMatchingSlot) {
        continue;
      }
    }

    // 6. Hard filter: budget cap (where total is known; unknown totals are flagged and NOT treated as within budget)
    if (filters.maxBudgetInr !== null) {
      if (budgetStatus === "over_budget") {
        excludedOverBudgetCount += 1;
        continue;
      }
      if (budgetStatus === "unknown_total" && !filters.includeUnknownFees) {
        excludedUnknownFeeCount += 1;
        continue;
      }
    }

    eligible.push(provider);
  }

  const scored: RankedCareProvider[] = eligible
    .map((provider) => ({
      ...provider,
      ranking: {
        ...rankSingleProvider(provider, filters),
        rank: 0,
      },
    }))
    .sort((a, b) => {
      if (b.ranking.totalScore !== a.ranking.totalScore) {
        return b.ranking.totalScore - a.ranking.totalScore;
      }
      if (a.distanceKm !== b.distanceKm) {
        return a.distanceKm - b.distanceKm;
      }
      return a.id - b.id;
    })
    .map((item, idx) => ({
      ...item,
      ranking: {
        ...item.ranking,
        rank: idx + 1,
      },
    }));

  return {
    results: scored,
    totalCatalogCount: providers.length,
    eligibleCount: scored.length,
    excludedOverBudgetCount,
    excludedUnknownFeeCount,
  };
}
