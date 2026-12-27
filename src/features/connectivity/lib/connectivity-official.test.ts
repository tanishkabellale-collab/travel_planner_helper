import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  filterOfficialConnectivitySources,
  parseConnectivityStateParam,
} from "@/features/connectivity/lib/connectivity-official";
import type { ConnectivityOfficialSource } from "@/features/connectivity/lib/connectivity-official-constants";

describe("Connectivity Finder official sources & multi-state filtering", () => {
  it("parses valid state query params and rejects invalid states", () => {
    assert.equal(parseConnectivityStateParam(null), "all");
    assert.equal(parseConnectivityStateParam("maharashtra"), "maharashtra");
    assert.equal(parseConnectivityStateParam("rajasthan"), "rajasthan");
    assert.throws(() => parseConnectivityStateParam("goa"));
  });

  it("excludes unverified sources cleanly", () => {
    const sample: ConnectivityOfficialSource[] = [
      {
        id: "1",
        slug: "trai",
        name: "TRAI",
        directoryKind: "government_regulator",
        statesCovered: ["maharashtra"],
        sourceUrl: "https://www.trai.gov.in/",
        sourceType: "government",
        coverageNotes: "Regulator portal.",
        liveCoverageAvailable: false,
        pricingAvailable: false,
        verifiedAt: "2026-12-27T00:00:00Z",
        dataStatus: "verified",
      },
      {
        id: "2",
        slug: "vi-esim",
        name: "Vi eSIM",
        directoryKind: "telecom_operator",
        statesCovered: ["maharashtra"],
        sourceUrl: "https://www.myvi.in/prepaid/esim-connection",
        sourceType: "official-provider",
        coverageNotes: "Unverified.",
        liveCoverageAvailable: false,
        pricingAvailable: false,
        verifiedAt: null,
        dataStatus: "unverified",
      },
    ];

    assert.equal(filterOfficialConnectivitySources(sample, "all").length, 1);
    assert.equal(filterOfficialConnectivitySources(sample, "maharashtra").length, 1);
  });

  it("seed SQL declares live_coverage_available = false and inserts zero fake hotspots", () => {
    const migrationSql = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/202612270005_connectivity_official_multistate.sql",
      ),
      "utf8",
    );
    assert.doesNotMatch(migrationSql, /state text[^;]*default\s+'maharashtra'/i);
    assert.match(migrationSql, /enable row level security/i);

    const seedSql = readFileSync(
      resolve(process.cwd(), "supabase/seed_connectivity_official.sql"),
      "utf8",
    );
    assert.doesNotMatch(seedSql, /insert into public\.connectivity_locations/i);
    assert.match(seedSql, /live_coverage_available = false/i);

    const verified = [...seedSql.matchAll(/'verified',\s*true/g)].length;
    const unverified = [...seedSql.matchAll(/'unverified',\s*true/g)].length;
    assert.equal(verified, 6);
    assert.equal(unverified, 2);
  });
});
