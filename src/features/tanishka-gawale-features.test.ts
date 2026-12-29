import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assessFairPrice, estimateTransportFare } from "@/features/fair-price/lib/pricingEngine";
import {
  detectTimeOverlaps,
  reorderItems,
  sumItineraryEstimatedCost,
} from "@/features/trip-planner/lib/tripPlannerUtils";
import { calculateTripCosts } from "@/features/true-cost/lib/calculationEngine";

describe("Tanishka Gawale Features Integration (#7, #8, #10)", () => {
  it("#7 True Cost Calculator: computes grandTotal, taxes, contingency, and per-person totals", () => {
    const res = calculateTripCosts({
      trip: {
        tripName: "Test Trip",
        destinationCountry: "India",
        departureDate: "2026-12-29",
        returnDate: "2026-12-31",
        primaryCurrency: "INR",
        adultsCount: 2,
        childrenCount: 0,
        targetBudget: 20000,
        contingencyPct: 10,
      },
      transports: [
        {
          id: "t1",
          transportMode: "train",
          provider: "Express Train",
          basePrice: 1000,
          taxes: 0,
          additionalCharges: 0,
          currency: "INR",
          passengers: 2,
          pricingScope: "per_person",
        },
      ],
      accommodations: [
        {
          id: "a1",
          propertyName: "Hotel",
          pricePerNight: 2000,
          currency: "INR",
          checkInDate: "2026-12-29",
          checkOutDate: "2026-12-31",
          rooms: 1,
          cleaningFee: 0,
          taxes: 0,
          serviceCharges: 0,
        },
      ],
      expenses: [],
    });
    assert.equal(res.ok, true);
    assert.equal(res.subtotals.transportation, 2000);
    assert.equal(res.subtotals.accommodation, 4000);
    assert.ok(res.grandTotal >= 6000);
    assert.equal(res.perPersonTotal, res.grandTotal / 2);
  });

  it("#8 Fair Price & Scam Guide: assesses quotes and estimates night transport fares", () => {
    const check = assessFairPrice({
      quotedPrice: 180,
      quotedCurrency: "INR",
      category: "local_transport",
      benchmark: {
        low_price: 85,
        typical_price: 110,
        high_price: 145,
        currency: "INR",
      },
    });
    assert.equal(check.ok, true);

    const fare = estimateTransportFare({
      rule: {
        base_fare: 26,
        base_distance_km: 1.5,
        per_km_rate: 17,
        waiting_per_min: 1.5,
        night_multiplier: 1.25,
        currency: "INR",
      },
      distanceKm: 5,
      isNight: true,
    });
    assert.equal(fare.ok, true);
  });

  it("#10 Trip Planner: detects overlaps, reorders stops, and sums estimated costs", () => {
    const items = [
      { id: "1", title: "Stop A", start_time: "09:00", end_time: "11:00", estimated_cost: 300 },
      { id: "2", title: "Stop B", start_time: "10:30", end_time: "12:00", estimated_cost: 700 },
    ];
    assert.equal(detectTimeOverlaps(items).length, 1);
    assert.equal(sumItineraryEstimatedCost(items), 1000);
    const swapped = reorderItems(items, 0, "down");
    assert.equal(swapped[0]?.id, "2");
  });
});
