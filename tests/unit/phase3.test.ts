import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findStaleFacts } from "@/lib/jobs/stale-facts";

// Dynamic import of ESM .mjs importer
import { mapOsmElement, normalizeOsmDump } from "../../scripts/import/import-osm-pune.mjs";

describe("Phase 3: OSM Pune importer trust & idempotency rules", () => {
  it("runs twice with zero duplicates and rejects vacant shops", () => {
    const sample = JSON.parse(
      fs
        .readFileSync(
          path.join(process.cwd(), "docs", "samples", "overpass-pune-sample.json"),
          "utf8"
        )
        .replace(/^\uFEFF/, "")
    );

    const run1 = normalizeOsmDump(sample, new Set());
    expect(run1.added).toBeGreaterThan(0);
    expect(run1.rejected).toBeGreaterThanOrEqual(1); // Croma shop=vacant

    // Imported facts must NEVER be auto-verified
    for (const rec of run1.records) {
      expect(rec.is_demo).toBe(false);
      for (const f of rec.facts) {
        expect(f.status).not.toBe("verified");
      }
    }

    // Second run with existing external IDs produces 0 added and all prior IDs marked duplicate
    const existing = new Set(run1.records.map((r: { externalId: string }) => r.externalId));
    const run2 = normalizeOsmDump(sample, existing);
    expect(run2.added).toBe(0);
    expect(run2.duplicates).toBe(run1.added);
  });

  it("keeps ramp, lift, and door_width_cm unknown when OSM only says wheelchair=yes", () => {
    const res = mapOsmElement({
      type: "node",
      id: 999999,
      lat: 18.52,
      lon: 73.85,
      tags: { name: "Test Venue", wheelchair: "yes" },
    });
    const byKey = new Map(
      (res.record?.facts ?? []).map((f) => [f.key, f])
    );
    expect(byKey.get("step_free")?.status).toBe("needs_verification");
    expect(byKey.get("ramp")?.status).toBe("unknown");
    expect(byKey.get("lift")?.status).toBe("unknown");
    expect(byKey.get("door_width_cm")?.status).toBe("unknown");
  });

  it("never imports EV vehicle chargers (amenity=charging_station)", () => {
    const res = mapOsmElement({
      type: "node",
      id: 888888,
      lat: 18.52,
      lon: 73.85,
      tags: { name: "EV Plug", amenity: "charging_station" },
    });
    expect(res.rejected).toBe("unsupported_tags");
  });
});

describe("Phase 3: Stale fact detection thresholds (30/90/180 days)", () => {
  it("flags WiFi/charging after 30d, doctors after 90d, and access after 180d", () => {
    const now = new Date("2026-12-26T00:00:00Z").getTime();
    const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

    const stale = findStaleFacts(
      [
        { id: "1", key: "download_mbps", status: "verified", checked_at: daysAgo(31) },
        { id: "2", key: "download_mbps", status: "verified", checked_at: daysAgo(15) },
        { id: "3", key: "fee_min", status: "verified", checked_at: daysAgo(95) },
        { id: "4", key: "fee_min", status: "verified", checked_at: daysAgo(60) },
        { id: "5", key: "ramp", status: "verified", checked_at: daysAgo(185) },
        { id: "6", key: "ramp", status: "verified", checked_at: daysAgo(120) },
      ],
      now
    );

    expect(stale.map((s) => s.factId)).toEqual(["1", "3", "5"]);
  });
});
