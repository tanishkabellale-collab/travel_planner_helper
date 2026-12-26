import { beforeEach, describe, expect, it } from "vitest";
import { calculateTripCost } from "@/lib/money/calculator";
import { DemoRepository, resetDemoStoreForTests } from "@/lib/db/demo-repository";

describe("Phase 5: Trip cost calculator & repository owner isolation", () => {
  beforeEach(() => {
    resetDemoStoreForTests();
  });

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

  it("isolates trips and support cases strictly by owner via repository", async () => {
    const repo = new DemoRepository();
    await repo.createTrip({ user_id: "user-a", title: "Private Trip A" });
    await repo.createCase({ user_id: "user-a", category: "safety", description: "Private safety note" });

    const tripsA = await repo.listTripsByUser("user-a");
    const tripsB = await repo.listTripsByUser("user-b");
    expect(tripsA.map((t) => t.title)).toEqual(["Private Trip A"]);
    expect(tripsB).toEqual([]);

    const casesB = await repo.listCasesForUser({
      id: "user-b",
      email: "b@example.com",
      name: "User B",
      role: "user",
      isDemo: true,
    });
    expect(casesB).toEqual([]);
  });
});
