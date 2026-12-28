import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ACCESSIBILITY_CRITERIA,
  ACCESSIBILITY_STATUS_META,
} from "@/features/accessibility/lib/accessibility-constants";
import {
  computeCrowdAnalytics,
  MIN_FORECAST_SAMPLES,
  MIN_HISTORICAL_SAMPLES,
} from "@/features/crowd-guide/lib/crowd-analytics";
import {
  planAccessibleRoutes,
  SAMPLE_TRANSPORT_OPTIONS,
} from "@/features/local-transport/lib/planner";
import { evaluateCompanionEligibility } from "@/features/solo-companions/lib/safety";
import {
  evaluateReviewTrustSignals,
  jaccardSimilarity,
} from "@/features/verified-reviews/lib/trust-signals";

describe("Prathmesh Features Integration (#11, #13, #16, #18, #19)", () => {
  it("#11 Review Trust: flags duplicate text, burst activity, and rating anomaly without auto-banning", () => {
    const now = Date.parse("2026-12-28T12:00:00Z");
    assert.equal(jaccardSimilarity("wheelchair ramp entrance", "wheelchair ramp entrance"), 1);

    const recent = Array.from({ length: 5 }, (_, i) => ({
      body: "Step free ramp at main gate worked great",
      rating: 4,
      createdAt: new Date(now - i * 5 * 60 * 1000).toISOString(),
    }));
    const signals = evaluateReviewTrustSignals(
      {
        rating: 1,
        body: "Step free ramp at main gate worked great",
        visitDate: null,
        evidenceCount: 0,
        recentPlaceReviews: recent,
        userRecentReviewCount24h: 4,
      },
      now,
    );
    const types = new Set(signals.map((s) => s.signalType));
    assert.ok(types.has("burst_activity"));
    assert.ok(types.has("duplicate_text"));
    assert.ok(types.has("rating_anomaly"));
    assert.ok(types.has("repetitive_activity"));
  });

  it("#13 Crowd Forecasting: enforces 3h freshness gate and minimum sample thresholds", () => {
    const now = Date.parse("2026-12-28T12:00:00Z");
    const empty = computeCrowdAnalytics([], now);
    assert.equal(empty.currentLevel, "unknown");
    assert.equal(empty.isStale, true);

    const staleFew = computeCrowdAnalytics(
      [
        {
          crowdLevel: "high",
          dataType: "community_report",
          observedAt: new Date(now - 6 * 60 * 60 * 1000).toISOString(),
          estimatedWaitMinutes: 20,
          sourceLabel: "Old obs",
        },
      ],
      now,
    );
    assert.equal(staleFew.currentLevel, "unknown");
    assert.equal(staleFew.estimatedWaitMinutes, null);

    const historical = computeCrowdAnalytics(
      Array.from({ length: MIN_HISTORICAL_SAMPLES }, (_, i) => ({
        crowdLevel: "moderate" as const,
        dataType: "historical_pattern" as const,
        observedAt: new Date(now - (10 + i) * 60 * 60 * 1000).toISOString(),
        estimatedWaitMinutes: null,
        sourceLabel: "Hist",
      })),
      now,
    );
    assert.equal(historical.dataType, "historical_pattern");
    assert.ok(historical.forecastNotes.includes(`/${MIN_FORECAST_SAMPLES}`));
  });

  it("#16 Accessibility Finder: exposes 17 criteria and 6 verification status definitions", () => {
    assert.equal(ACCESSIBILITY_CRITERIA.length, 17);
    assert.equal(Object.keys(ACCESSIBILITY_STATUS_META).length, 6);
  });

  it("#18 Solo Traveller Safety: strictly blocks minors and unverified accounts; meetups always false", () => {
    const minor = evaluateCompanionEligibility({
      ageGroup: "minor",
      ageAssuranceStatus: "moderator_verified",
      companionOptIn: true,
    });
    assert.equal(minor.eligibleForAdultDiscovery, false);
    assert.equal(minor.meetupsAllowed, false);

    const unverifiedAdult = evaluateCompanionEligibility({
      ageGroup: "adult",
      ageAssuranceStatus: "unverified",
      companionOptIn: true,
    });
    assert.equal(unverifiedAdult.eligibleForAdultDiscovery, false);

    const eligibleAdult = evaluateCompanionEligibility({
      ageGroup: "adult",
      ageAssuranceStatus: "moderator_verified",
      companionOptIn: true,
    });
    assert.equal(eligibleAdult.eligibleForAdultDiscovery, true);
    assert.equal(eligibleAdult.meetupsAllowed, false);
  });

  it("#19 Local Transport: filters by mode, origin/destination, and wheelchair accessibility", () => {
    const accessibleOnly = planAccessibleRoutes(SAMPLE_TRANSPORT_OPTIONS, {
      wheelchairOnly: true,
    });
    assert.equal(accessibleOnly.length, 1);
    assert.equal(accessibleOnly[0]?.id, "up-lucknow-metro-demo");

    const ferries = planAccessibleRoutes(SAMPLE_TRANSPORT_OPTIONS, { mode: "ferry" });
    assert.equal(ferries.length, 1);
    assert.equal(ferries[0]?.stateId, "kerala");
  });
});
