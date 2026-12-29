import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEMO_BENCHMARKS,
  estimateMeteredFare,
  evaluatePriceQuote,
  SCAM_ALERTS,
} from "./pricing";

describe("Feature #8 Fair Price & Scam Guide — pricing engine", () => {
  it("classifies quotes across all fairness bands and returns insufficient_data when benchmark is null", () => {
    const bench = DEMO_BENCHMARKS[0]; // Mumbai taxi: min 110, typical 145, max 190, tol 12%
    assert.ok(bench);
    assert.equal(evaluatePriceQuote(bench, 90, 1).assessmentKey, "below_typical");
    assert.equal(evaluatePriceQuote(bench, 150, 1).assessmentKey, "fair_price");
    assert.equal(evaluatePriceQuote(bench, 205, 1).assessmentKey, "slightly_expensive");
    assert.equal(evaluatePriceQuote(bench, 235, 1).assessmentKey, "potentially_overpriced");
    assert.equal(evaluatePriceQuote(bench, 350, 1).assessmentKey, "significantly_overpriced");
    assert.equal(evaluatePriceQuote(null, 200, 1).assessmentKey, "insufficient_data");
  });

  it("computes metered fare with base distance, waiting, night surcharge, and tolls", () => {
    const fare = estimateMeteredFare({
      baseFare: 28,
      baseKm: 1.5,
      perKmRate: 18.66,
      distanceKm: 6.5,
      waitingMinutes: 10,
      waitingRatePerMin: 1,
      nightSurchargePct: 25,
      isNight: true,
      tolls: 40,
    });
    assert.equal(fare.distanceCharge, 93.3);
    assert.equal(fare.waitingCharge, 10);
    // subtotal = 28 + 93.3 + 10 = 131.3; night 25% = 32.83; + 40 tolls = 204.13
    assert.equal(fare.nightSurcharge, 32.83);
    assert.equal(fare.total, 204.13);
  });

  it("labels every benchmark clearly as DEMO DATA and includes critical scam awareness", () => {
    assert.ok(DEMO_BENCHMARKS.length >= 5);
    assert.ok(DEMO_BENCHMARKS.every((b) => b.isDemo === true));
    assert.ok(SCAM_ALERTS.length >= 3);
  });
});
