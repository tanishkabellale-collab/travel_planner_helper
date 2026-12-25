import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CareProvider, CareSearchFilters } from "../types";
import { calculateFeeBreakdown, evaluateBudgetStatus } from "./care-pricing";
import { computeBayesianReviewConfidence, filterAndRankCareProviders } from "./care-ranking";
import { evaluateVerificationEvidence } from "./care-verification";

function makeProvider(
  overrides: Partial<CareProvider> & { id: number; name: string },
): CareProvider {
  const fees =
    overrides.fees ??
    calculateFeeBreakdown({
      consultationInr: 700,
      registrationInr: 100,
      bookingInr: 50,
    });
  const verification =
    overrides.verification ??
    evaluateVerificationEvidence({
      status: "simulated_verified",
      source: "synthetic_demo",
      matchStatus: "demo_match",
      lastCheckedAt: "2026-12-25T10:00:00+05:30",
    });

  return {
    id: overrides.id,
    slug: `doc-${overrides.id}`,
    name: overrides.name,
    experienceYears: overrides.experienceYears ?? 10,
    specialty: overrides.specialty ?? { id: 1, slug: "general-medicine", name: "General Medicine" },
    facility: overrides.facility ?? {
      id: 1,
      slug: "clinic-1",
      name: "Demo Care Clinic 01",
      area: "Pune",
      city: "Pune",
      coordinates: { lat: 18.5156, lng: 73.854 },
      isSynthetic: true,
      isDemo: true,
    },
    fees,
    availability: overrides.availability ?? [
      {
        id: 1,
        dayOffset: 0,
        dayLabel: "Today (25 Dec)",
        demoDate: "2026-12-25",
        timeLocal: "09:00",
        timezone: "Asia/Kolkata",
        available: true,
        isDemo: true,
      },
      {
        id: 2,
        dayOffset: 1,
        dayLabel: "Tomorrow (26 Dec)",
        demoDate: "2026-12-26",
        timeLocal: "16:00",
        timezone: "Asia/Kolkata",
        available: false,
        isDemo: true,
      },
    ],
    openSlotCount: 1,
    verification,
    reviews: overrides.reviews ?? {
      count: 4,
      averageRating: 4.5,
      bayesianScore: 75,
      isSynthetic: true,
    },
    distanceKm: 0,
    budgetStatus: "no_cap",
    isSynthetic: true,
    isDemo: true,
    provenance: "simulated",
    source: "synthetic_demo",
    verifiedAt: "2026-12-25T10:00:00+05:30",
  };
}

const baseFilters: CareSearchFilters = {
  query: "",
  specialtySlug: "all",
  area: "pune-center",
  originLat: 18.5156,
  originLng: 73.854,
  radius: "25",
  maxBudgetInr: null,
  includeUnknownFees: false,
  dayOffset: "any",
  timeSlot: "any",
  verificationFilter: "all",
};

describe("VerifiedCareFinder Pricing & Unknown Fees", () => {
  it("never treats a null fee as 0 and flags incomplete totals", () => {
    const unknownReg = calculateFeeBreakdown({
      consultationInr: 500,
      registrationInr: null,
      bookingInr: 0,
    });
    assert.equal(unknownReg.isTotalComplete, false);
    assert.equal(unknownReg.estimatedTotalInr, null);
    assert.equal(unknownReg.knownSubtotalInr, 500);
    assert.deepEqual(unknownReg.unknownComponents, ["registration"]);
    assert.equal(evaluateBudgetStatus(unknownReg, 800), "unknown_total");
  });

  it("sums complete INR fees accurately", () => {
    const complete = calculateFeeBreakdown({
      consultationInr: 600,
      registrationInr: 100,
      bookingInr: 0,
    });
    assert.equal(complete.isTotalComplete, true);
    assert.equal(complete.estimatedTotalInr, 700);
    assert.equal(evaluateBudgetStatus(complete, 700), "within_budget");
    assert.equal(evaluateBudgetStatus(complete, 650), "over_budget");
  });
});

describe("VerifiedCareFinder Verification & Stale Evidence", () => {
  it("never grants a verified badge for expired or stale evidence", () => {
    const expired = evaluateVerificationEvidence({
      status: "expired",
      matchStatus: "stale_recheck_required",
      lastCheckedAt: "2025-11-15T10:00:00+05:30",
    });
    assert.equal(expired.effectiveStatus, "expired");
    assert.equal(expired.isStale, true);
    assert.equal(expired.isVerifiedBadgeAllowed, false);
    assert.match(expired.badgeLabel, /Recheck Required/i);

    // Even if raw status claims simulated_verified, >180 day old check forces recheck required
    const staleVerified = evaluateVerificationEvidence({
      status: "simulated_verified",
      matchStatus: "demo_match",
      lastCheckedAt: "2025-01-01T10:00:00+05:30",
    });
    assert.equal(staleVerified.effectiveStatus, "expired");
    assert.equal(staleVerified.isStale, true);
    assert.equal(staleVerified.isVerifiedBadgeAllowed, false);
  });

  it("distinguishes pending and unverified records without verified badge", () => {
    const pending = evaluateVerificationEvidence({
      status: "pending",
      matchStatus: "pending_review",
    });
    const unverified = evaluateVerificationEvidence({
      status: "unverified",
      matchStatus: "unmatched",
    });
    assert.equal(pending.isVerifiedBadgeAllowed, false);
    assert.equal(unverified.isVerifiedBadgeAllowed, false);
  });
});

describe("VerifiedCareFinder Hard Filters, Ranking & Simulated Labels", () => {
  const sampleCatalog: CareProvider[] = [
    makeProvider({
      id: 1,
      name: "Dr. Verified Near",
      specialty: { id: 1, slug: "general-medicine", name: "General Medicine" },
      fees: calculateFeeBreakdown({ consultationInr: 600, registrationInr: 100, bookingInr: 50 }), // 750
    }),
    makeProvider({
      id: 2,
      name: "Dr. Unknown Fee",
      specialty: { id: 1, slug: "general-medicine", name: "General Medicine" },
      fees: calculateFeeBreakdown({ consultationInr: 400, registrationInr: null, bookingInr: 0 }),
    }),
    makeProvider({
      id: 3,
      name: "Dr. Over Budget Cardio",
      specialty: { id: 4, slug: "cardiology", name: "Cardiology" },
      fees: calculateFeeBreakdown({ consultationInr: 1400, registrationInr: 100, bookingInr: 50 }), // 1550
    }),
    makeProvider({
      id: 4,
      name: "Dr. Expired Unavail",
      specialty: { id: 1, slug: "general-medicine", name: "General Medicine" },
      fees: calculateFeeBreakdown({ consultationInr: 500, registrationInr: 0, bookingInr: 0 }),
      verification: evaluateVerificationEvidence({
        status: "expired",
        matchStatus: "stale_recheck_required",
        lastCheckedAt: "2025-10-01T10:00:00+05:30",
      }),
      availability: [
        {
          id: 99,
          dayOffset: 2,
          dayLabel: "Day +2 (27 Dec)",
          demoDate: "2026-12-27",
          timeLocal: "18:00",
          timezone: "Asia/Kolkata",
          available: true,
          isDemo: true,
        },
      ],
    }),
  ];

  it("filters strictly by specialty", () => {
    const res = filterAndRankCareProviders(sampleCatalog, {
      ...baseFilters,
      specialtySlug: "cardiology",
    });
    assert.equal(res.results.length, 1);
    assert.equal(res.results[0]?.id, 3);
  });

  it("excludes over-budget totals and unknown totals under strict budget cap", () => {
    const res = filterAndRankCareProviders(sampleCatalog, {
      ...baseFilters,
      maxBudgetInr: 800,
    });
    assert.equal(res.excludedUnknownFeeCount, 1);
    assert.equal(res.excludedOverBudgetCount, 1);
    assert.equal(
      res.results.some((r) => r.id === 2 || r.id === 3),
      false,
    );
    assert.ok(res.results.some((r) => r.id === 1));

    const withFlaggedUnknown = filterAndRankCareProviders(sampleCatalog, {
      ...baseFilters,
      maxBudgetInr: 800,
      includeUnknownFees: true,
    });
    const flaggedUnknown = withFlaggedUnknown.results.find((r) => r.id === 2);
    assert.ok(flaggedUnknown);
    assert.equal(flaggedUnknown.budgetStatus, "unknown_total");
    assert.equal(flaggedUnknown.fees.isTotalComplete, false);
    assert.equal(flaggedUnknown.fees.estimatedTotalInr, null);
    assert.equal(
      flaggedUnknown.ranking.components.find((c) => c.key === "affordability")?.normalizedScore,
      0,
    );
  });

  it("recalculates ranking when origin coordinates change", () => {
    const movedCatalog: CareProvider[] = [
      makeProvider({
        id: 10,
        name: "Dr. Pune Center",
        facility: {
          id: 10,
          slug: "clinic-pune",
          name: "Pune Center Clinic",
          area: "Pune",
          city: "Pune",
          coordinates: { lat: 18.5156, lng: 73.854 },
          isSynthetic: true,
          isDemo: true,
        },
      }),
      makeProvider({
        id: 11,
        name: "Dr. Hinjawadi",
        facility: {
          id: 11,
          slug: "clinic-hinjawadi",
          name: "Hinjawadi Clinic",
          area: "Hinjawadi",
          city: "Pune",
          coordinates: { lat: 18.5966, lng: 73.7342 },
          isSynthetic: true,
          isDemo: true,
        },
      }),
    ];

    const fromPune = filterAndRankCareProviders(movedCatalog, baseFilters);
    assert.equal(fromPune.results[0]?.id, 10);

    const fromHinjawadi = filterAndRankCareProviders(movedCatalog, {
      ...baseFilters,
      originLat: 18.5966,
      originLng: 73.7342,
    });
    assert.equal(fromHinjawadi.results[0]?.id, 11);
  });

  it("filters by simulated day and time availability", () => {
    const res = filterAndRankCareProviders(sampleCatalog, {
      ...baseFilters,
      dayOffset: "2",
      timeSlot: "18:00",
    });
    assert.equal(res.results.length, 1);
    assert.equal(res.results[0]?.id, 4);
  });

  it("returns explicit empty results when filters exclude all candidates", () => {
    const res = filterAndRankCareProviders(sampleCatalog, {
      ...baseFilters,
      maxBudgetInr: 200,
    });
    assert.equal(res.results.length, 0);
  });

  it("ranks simulated_verified higher than expired/unverified and maintains provenance labels", () => {
    const res = filterAndRankCareProviders(sampleCatalog, baseFilters);
    assert.equal(res.results[0]?.id, 1);
    assert.equal(res.results[0]?.ranking.components.length, 5);
    assert.equal(res.results[0]?.provenance, "simulated");
    assert.equal(res.results[0]?.isDemo, true);
  });

  it("reduces single-review small-sample rating inflation via Bayesian shrinkage", () => {
    const singleFive = computeBayesianReviewConfidence([5]);
    const fiveStrong = computeBayesianReviewConfidence([5, 5, 4, 5, 5]);
    assert.ok(fiveStrong.bayesianScore > singleFive.bayesianScore);
  });
});
