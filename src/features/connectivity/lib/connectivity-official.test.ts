import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  filterOfficialConnectivitySources,
  formatConnectivityVerifiedDate,
  isConnectivityVerificationStale,
  parseConnectivityDirectoryKindParam,
  parseConnectivityStateParam,
} from "@/features/connectivity/lib/connectivity-official";
import type { ConnectivityOfficialSource } from "@/features/connectivity/lib/connectivity-official-constants";
import { buildConnectivitySearchParams } from "@/features/connectivity/lib/connectivity-service";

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
    assert.equal(verified, 7);
    assert.equal(unverified, 1);
  });

  it("validates directory-kind filter and flags stale, missing, or invalid verification dates", () => {
    assert.equal(parseConnectivityDirectoryKindParam(null), "all");
    assert.equal(
      parseConnectivityDirectoryKindParam("government_regulator"),
      "government_regulator",
    );
    assert.equal(
      parseConnectivityDirectoryKindParam("public_wifi_framework"),
      "public_wifi_framework",
    );
    assert.equal(parseConnectivityDirectoryKindParam("telecom_operator"), "telecom_operator");
    assert.throws(() => parseConnectivityDirectoryKindParam("unknown_kind"));

    const asOfIso = "2026-12-30T00:00:00Z";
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
        slug: "airtel",
        name: "Airtel",
        directoryKind: "telecom_operator",
        statesCovered: ["maharashtra"],
        sourceUrl: "https://www.airtel.in/esim",
        sourceType: "official-provider",
        coverageNotes: "Operator portal.",
        liveCoverageAvailable: false,
        pricingAvailable: false,
        verifiedAt: "2025-01-01T00:00:00Z",
        dataStatus: "verified",
      },
    ];

    const regulators = filterOfficialConnectivitySources(
      sample,
      "all",
      "government_regulator",
      asOfIso,
    );
    assert.equal(regulators.length, 1);
    assert.equal(regulators[0]?.slug, "trai");
    assert.equal(regulators[0]?.isVerificationStale, false);

    const operators = filterOfficialConnectivitySources(sample, "all", "telecom_operator", asOfIso);
    assert.equal(operators.length, 1);
    assert.equal(operators[0]?.slug, "airtel");
    assert.equal(operators[0]?.isVerificationStale, true);

    assert.equal(isConnectivityVerificationStale(null, asOfIso), true);
    assert.equal(isConnectivityVerificationStale("not-a-date", asOfIso), true);
    assert.equal(formatConnectivityVerifiedDate("2026-12-30T00:00:00Z"), "2026-12-30");
    assert.equal(formatConnectivityVerifiedDate(null), null);
    assert.equal(formatConnectivityVerifiedDate("not-a-date"), null);
  });

  it("preserves state, kind, and unrelated URL params when Demo Simulator filters change", () => {
    const initial = new URLSearchParams(
      "state=kerala&kind=telecom_operator&utm_source=safar&q=cafe&type=wifi&spot=old-spot&nearby=1",
    );

    const updated = buildConnectivitySearchParams(initial, {
      query: "airport",
      filter: "esim",
      spotId: "pune-airport-demo",
      nearby: false,
    });

    assert.equal(updated.get("state"), "kerala");
    assert.equal(updated.get("kind"), "telecom_operator");
    assert.equal(updated.get("utm_source"), "safar");
    assert.equal(updated.get("q"), "airport");
    assert.equal(updated.get("type"), "esim");
    assert.equal(updated.get("spot"), "pune-airport-demo");
    assert.equal(updated.get("nearby"), null);

    const cleared = buildConnectivitySearchParams(updated, {
      query: "   ",
      filter: "all",
      spotId: null,
      nearby: false,
    });

    assert.equal(cleared.get("state"), "kerala");
    assert.equal(cleared.get("kind"), "telecom_operator");
    assert.equal(cleared.get("utm_source"), "safar");
    assert.equal(cleared.get("q"), null);
    assert.equal(cleared.get("type"), null);
    assert.equal(cleared.get("spot"), null);
  });
});
