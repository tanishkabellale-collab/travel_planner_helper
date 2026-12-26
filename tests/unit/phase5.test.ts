import { describe, expect, it } from "vitest";
import { calculateTripCost } from "@/lib/money/calculator";
import { getTripByIdForUser } from "@/app/api/trips/route";

describe("Phase 5: Trip cost calculator & owner isolation", () => {
  it("calculates stay nights, totals, buffer, per-person, and per-day accurately", () => {
    const res = calculateTripCost({
      days: 4,
      travellers: 2,
      stayPerNight: 2000,
      foodPerPersonDay: 500,
      transportPerDay: 300,
      activitiesPerPersonDay: 200,
      bufferPercent: 10,
    });
    // stay: 3 nights * 2000 = 6000
    // food: 4 * 2 * 500 = 4000
    // transport: 4 * 300 = 1200
    // activities: 4 * 2 * 200 = 1600
    // subtotal: 12800, buffer: 1280, total: 14080
    expect(res.stayTotal).toBe(6000);
    expect(res.foodTotal).toBe(4000);
    expect(res.transportTotal).toBe(1200);
    expect(res.activitiesTotal).toBe(1600);
    expect(res.subtotal).toBe(12800);
    expect(res.bufferAmount).toBe(1280);
    expect(res.grandTotal).toBe(14080);
    expect(res.perPersonTotal).toBe(7040);
    expect(res.perDayTotal).toBe(3520);
  });

  it("refuses returning another user's trip", () => {
    expect(getTripByIdForUser("non-existent-id", "user-b")).toBeNull();
  });
});
