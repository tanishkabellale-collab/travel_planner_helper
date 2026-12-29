import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  detectDayOverlaps,
  getTripLifecycle,
  reorderDayItems,
  SAMPLE_TRIPS,
  sumItineraryCost,
} from "./planner";

describe("Feature #10 Trip Planner & Itinerary — pure helpers", () => {
  it("classifies trip lifecycle accurately relative to today", () => {
    assert.equal(getTripLifecycle({ departureDate: "2027-01-10", returnDate: "2027-01-12" }, "2027-01-05"), "upcoming");
    assert.equal(getTripLifecycle({ departureDate: "2027-01-10", returnDate: "2027-01-12" }, "2027-01-11"), "ongoing");
    assert.equal(getTripLifecycle({ departureDate: "2027-01-10", returnDate: "2027-01-12" }, "2027-01-20"), "completed");
  });

  it("detects overlapping time windows without blocking valid sequential activities", () => {
    const overlaps = detectDayOverlaps([
      { id: "1", dayNumber: 1, title: "A", category: "sightseeing", startTime: "09:00", endTime: "11:00", location: "", estimatedCost: 0, status: "planned", sortOrder: 0 },
      { id: "2", dayNumber: 1, title: "B", category: "food", startTime: "10:30", endTime: "12:00", location: "", estimatedCost: 0, status: "planned", sortOrder: 1 },
      { id: "3", dayNumber: 1, title: "C", category: "food", startTime: "12:00", endTime: "13:00", location: "", estimatedCost: 0, status: "planned", sortOrder: 2 },
    ]);
    assert.equal(overlaps.length, 1);
    assert.deepEqual(overlaps[0], { first: "A", second: "B" });
  });

  it("reorders day items and sums estimated costs accurately", () => {
    const sampleTrip = SAMPLE_TRIPS[0];
    assert.ok(sampleTrip);
    const day1 = sampleTrip.items.filter((i) => i.dayNumber === 1);
    const moved = reorderDayItems(day1, "sp-2", "up");
    assert.equal(moved[0]?.id, "sp-2");
    assert.equal(sumItineraryCost(sampleTrip.items), 650);
  });
});
