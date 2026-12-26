import { beforeEach, describe, expect, it } from "vitest";
import {
  DemoRepository,
  resetDemoStoreForTests,
} from "@/lib/db/demo-repository";
import { DEMO_ADMIN_ID, DEMO_USER_ID } from "@/lib/db/seed-data";
import { checkRateLimit, resetRateLimitForTests } from "@/lib/rate-limit";
import { createReportSchema, placeQuerySchema, reviewReportSchema } from "@/lib/validation";

const demoUser = {
  id: DEMO_USER_ID,
  email: "user@demo.travelerly",
  name: "Demo Traveller",
  role: "user" as const,
  isDemo: true,
};

const demoAdmin = {
  id: DEMO_ADMIN_ID,
  email: "admin@demo.travelerly",
  name: "Local Demo Reviewer",
  role: "admin" as const,
  isDemo: true,
};

describe("DemoRepository trust rules & report workflow", () => {
  beforeEach(() => {
    resetDemoStoreForTests();
    resetRateLimitForTests();
  });

  it("excludes places whose fact is unknown when filtering by that fact", async () => {
    const repo = new DemoRepository();
    const res = await repo.listPlaces({ filters: ["lift"] });

    // Deccan Courtyard Cafe, Swargate Lounge, and Kalyani Veranda have lift = null (unknown)
    const names = res.items.map((p) => p.name);
    expect(names).toContain("Wada Heritage Library (Demo)");
    expect(names).toContain("Aundh Step-Free Community Hall (Demo)");
    expect(names).not.toContain("Deccan Courtyard Cafe (Demo)");
    expect(names).not.toContain("Kalyani Veranda Roasters (Demo)");
  });

  it("keeps public verified fact unchanged when a report is submitted, then updates after admin approval and writes audit log", async () => {
    const repo = new DemoRepository();
    const cafeId = "20000000-0000-4000-8000-000000000001";

    const before = await repo.getPlaceById(cafeId);
    const beforeSpeed = before?.facts.find((f) => f.key === "download_mbps");
    expect(beforeSpeed?.value).toBe(42);
    expect(beforeSpeed?.status).toBe("verified");

    const report = await repo.createReport({
      place_id: cafeId,
      fact_id: beforeSpeed?.id ?? null,
      fact_key: "download_mbps",
      value: 18,
      note: "Checked Sunday afternoon",
      user: demoUser,
    });
    expect(report.status).toBe("pending");

    // Public value MUST still be 42 while report is pending
    const duringPending = await repo.getPlaceById(cafeId);
    expect(
      duringPending?.facts.find((f) => f.key === "download_mbps")?.value
    ).toBe(42);

    // Admin approves
    const reviewed = await repo.reviewReport({
      report_id: report.id,
      decision: "approved",
      reason: "Confirmed by student volunteer",
      admin: demoAdmin,
    });
    expect(reviewed.status).toBe("approved");

    // Public value is now updated and verified, audit log entry created
    const after = await repo.getPlaceById(cafeId);
    const afterSpeed = after?.facts.find((f) => f.key === "download_mbps");
    expect(afterSpeed?.value).toBe(18);
    expect(afterSpeed?.status).toBe("verified");
    expect(afterSpeed?.checked_at).toBeTruthy();

    const logs = await repo.listAuditLogs();
    expect(logs.length).toBeGreaterThanOrEqual(1);
    expect(logs[0]?.action).toBe("approve_report");
  });

  it("keeps public value unchanged when admin rejects a report", async () => {
    const repo = new DemoRepository();
    const cafeId = "20000000-0000-4000-8000-000000000001";

    const report = await repo.createReport({
      place_id: cafeId,
      fact_key: "download_mbps",
      value: 999,
      user: demoUser,
    });

    await repo.reviewReport({
      report_id: report.id,
      decision: "rejected",
      reason: "Unrealistic reading",
      admin: demoAdmin,
    });

    const after = await repo.getPlaceById(cafeId);
    expect(after?.facts.find((f) => f.key === "download_mbps")?.value).toBe(42);
  });

  it("saves and unsaves places per user", async () => {
    const repo = new DemoRepository();
    const cafeId = "20000000-0000-4000-8000-000000000001";

    await repo.savePlace(demoUser.id, cafeId);
    expect(await repo.listSavedPlaceIds(demoUser.id)).toEqual([cafeId]);

    await repo.unsavePlace(demoUser.id, cafeId);
    expect(await repo.listSavedPlaceIds(demoUser.id)).toEqual([]);
  });

  it("supports search and sort cleanly", async () => {
    const repo = new DemoRepository();
    const res = await repo.listPlaces({ q: "clinic", sort: "name" });
    expect(res.items.length).toBeGreaterThanOrEqual(2);
    expect(res.items.some((p) => p.name === "Banyan Care Clinic (Demo)")).toBe(true);
    const names = res.items.map((p) => p.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });
});

describe("Zod validation & rate limiting", () => {
  beforeEach(() => {
    resetRateLimitForTests();
  });

  it("parses comma-separated filters safely", () => {
    const parsed = placeQuerySchema.parse({ filters: "lift, step_free, " });
    expect(parsed.filters).toEqual(["lift", "step_free"]);
  });

  it("rejects invalid report payloads", () => {
    const bad = createReportSchema.safeParse({
      place_id: "not-a-uuid",
      fact_key: "BAD KEY!",
      value: 10,
    });
    expect(bad.success).toBe(false);
  });

  it("validates review decisions", () => {
    expect(reviewReportSchema.safeParse({ decision: "approved" }).success).toBe(true);
    expect(reviewReportSchema.safeParse({ decision: "delete" }).success).toBe(false);
  });

  it("rate limits excessive report submissions", () => {
    const key = "test:user-1";
    for (let i = 0; i < 8; i++) {
      expect(checkRateLimit(key, 8, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit(key, 8, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
