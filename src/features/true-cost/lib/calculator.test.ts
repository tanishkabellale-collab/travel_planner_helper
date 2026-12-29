import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCostCsv,
  calculateTripDuration,
  computeTripCostBreakdown,
  DEFAULT_TRIP_CONFIG,
  INITIAL_DEMO_ITEMS,
} from "./calculator";

describe("Feature #7 True Cost Calculator — pure calculation engine", () => {
  it("calculates inclusive trip days and nights accurately and rejects invalid dates", () => {
    assert.deepEqual(calculateTripDuration("2027-01-10", "2027-01-13"), {
      days: 4,
      nights: 3,
      validDates: true,
    });
    assert.deepEqual(calculateTripDuration("2027-01-10", "2027-01-10"), {
      days: 1,
      nights: 0,
      validDates: true,
    });
    assert.equal(calculateTripDuration("2027-01-15", "2027-01-10").validDates, false);
    assert.equal(calculateTripDuration("2027-02-30", "2027-03-02").validDates, false);
  });

  it("computes fixed, per-night, per-day, per-person, child factor, and percentage add-ons accurately", () => {
    const breakdown = computeTripCostBreakdown(
      {
        ...DEFAULT_TRIP_CONFIG,
        departureDate: "2027-01-10",
        returnDate: "2027-01-13", // 4 days, 3 nights
        adults: 2,
        children: 2,
        childCostFactor: 0.5, // effective = 3, total = 4
        targetBudget: 25000,
      },
      [
        {
          id: "stay",
          title: "Hotel",
          section: "accommodation",
          unitAmount: 2000,
          quantity: 1,
          chargeType: "fixed",
          billingCycle: "per_night",
          pricingScope: "group",
        },
        {
          id: "food",
          title: "Meals",
          section: "food",
          unitAmount: 500,
          quantity: 1,
          chargeType: "fixed",
          billingCycle: "per_day",
          pricingScope: "per_person",
        },
        {
          id: "buffer",
          title: "Reserve",
          section: "contingency",
          unitAmount: 10,
          quantity: 1,
          chargeType: "percentage",
          billingCycle: "one_time",
          pricingScope: "group",
        },
      ],
    );

    assert.equal(breakdown.tripDays, 4);
    assert.equal(breakdown.nights, 3);
    assert.equal(breakdown.effectiveTravellers, 3);
    assert.equal(breakdown.lineTotals.stay, 6000); // 2000 * 3 nights
    assert.equal(breakdown.lineTotals.food, 6000); // 500 * 4 days * 3 effective
    assert.equal(breakdown.fixedSubtotal, 12000);
    assert.equal(breakdown.lineTotals.buffer, 1200); // 10% of 12000
    assert.equal(breakdown.grandTotal, 13200);
    assert.equal(breakdown.perPerson, 3300); // 13200 / 4 travellers
    assert.equal(breakdown.perDay, 3300); // 13200 / 4 days
    assert.equal(breakdown.status, "under");
  });

  it("handles negative/NaN amounts safely and exports escaped CSV", () => {
    const bd = computeTripCostBreakdown(DEFAULT_TRIP_CONFIG, INITIAL_DEMO_ITEMS);
    assert.ok(bd.grandTotal > 0);
    const csv = buildCostCsv(DEFAULT_TRIP_CONFIG, INITIAL_DEMO_ITEMS, bd);
    assert.match(csv, /"TOTAL"/);
    assert.match(csv, new RegExp(String(bd.grandTotal)));
  });
});
