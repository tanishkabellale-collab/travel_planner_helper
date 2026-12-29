import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  filterOfficialEvNetworks,
  formatPowerMapVerifiedDate,
  isPowerMapVerificationStale,
  parsePowerMapNetworkKindParam,
  parsePowerMapStateParam,
} from "@/features/powermap/lib/powermap-official";
import type { PowerMapOfficialEvNetwork } from "@/features/powermap/lib/powermap-official-constants";

describe("PowerMap official EV networks & multi-state filtering", () => {
  it("parses valid state query params and rejects invalid states", () => {
    assert.equal(parsePowerMapStateParam(null), "all");
    assert.equal(parsePowerMapStateParam("assam"), "assam");
    assert.equal(parsePowerMapStateParam("kerala"), "kerala");
    assert.throws(() => parsePowerMapStateParam("goa"));
  });

  it("excludes unverified networks and isolates coverage strictly by state", () => {
    const sample: PowerMapOfficialEvNetwork[] = [
      {
        id: "1",
        slug: "msedcl",
        name: "MSEDCL",
        networkKind: "state_nodal_agency",
        statesCovered: ["maharashtra"],
        sourceUrl: "https://evincentive.mahadiscom.in/EVCS/",
        sourceType: "government",
        coverageNotes: "Maharashtra nodal agency.",
        liveStatusAvailable: false,
        verifiedAt: "2026-12-27T00:00:00Z",
        dataStatus: "verified",
      },
      {
        id: "2",
        slug: "ev-yatra",
        name: "EV Yatra",
        networkKind: "government_portal",
        statesCovered: ["maharashtra", "kerala"],
        sourceUrl: "https://evyatra.beeindia.gov.in/",
        sourceType: "government",
        coverageNotes: "Unverified probe.",
        liveStatusAvailable: false,
        verifiedAt: null,
        dataStatus: "unverified",
      },
    ];

    assert.equal(filterOfficialEvNetworks(sample, "all").length, 1);
    assert.equal(filterOfficialEvNetworks(sample, "maharashtra").length, 1);
    assert.equal(filterOfficialEvNetworks(sample, "kerala").length, 0);
  });

  it("seed SQL declares live_status_available = false and inserts zero fake individual EV stations", () => {
    const migrationSql = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/202612270004_powermap_official_ev_multistate.sql",
      ),
      "utf8",
    );
    assert.doesNotMatch(migrationSql, /state text[^;]*default\s+'maharashtra'/i);
    assert.match(migrationSql, /enable row level security/i);

    const seedSql = readFileSync(
      resolve(process.cwd(), "supabase/seed_powermap_official.sql"),
      "utf8",
    );
    assert.doesNotMatch(seedSql, /insert into public\.powermap_locations/i);
    assert.match(seedSql, /live_status_available = false/i);

    const verified = [...seedSql.matchAll(/'verified',\s*true/g)].length;
    const unverified = [...seedSql.matchAll(/'unverified',\s*true/g)].length;
    assert.equal(verified, 8);
    assert.equal(unverified, 1);
  });

  it("validates network-kind filter and flags stale, missing, or invalid verification dates", () => {
    assert.equal(parsePowerMapNetworkKindParam(null), "all");
    assert.equal(parsePowerMapNetworkKindParam("government_portal"), "government_portal");
    assert.equal(parsePowerMapNetworkKindParam("state_nodal_agency"), "state_nodal_agency");
    assert.equal(parsePowerMapNetworkKindParam("cpo_operator"), "cpo_operator");
    assert.throws(() => parsePowerMapNetworkKindParam("private_dealer"));

    const asOfIso = "2026-12-30T00:00:00Z";
    const sample: PowerMapOfficialEvNetwork[] = [
      {
        id: "1",
        slug: "bee",
        name: "BEE India",
        networkKind: "government_portal",
        statesCovered: ["maharashtra"],
        sourceUrl: "https://beeindia.gov.in/",
        sourceType: "government",
        coverageNotes: "National portal.",
        liveStatusAvailable: false,
        verifiedAt: "2026-12-27T00:00:00Z",
        dataStatus: "verified",
      },
      {
        id: "2",
        slug: "tata-power",
        name: "Tata Power EZ Charge",
        networkKind: "cpo_operator",
        statesCovered: ["maharashtra"],
        sourceUrl: "https://www.tatapower.com/ezcharge",
        sourceType: "official-provider",
        coverageNotes: "EV operator.",
        liveStatusAvailable: false,
        verifiedAt: "2025-01-01T00:00:00Z",
        dataStatus: "verified",
      },
    ];

    const govOnly = filterOfficialEvNetworks(sample, "all", "government_portal", asOfIso);
    assert.equal(govOnly.length, 1);
    assert.equal(govOnly[0]?.slug, "bee");
    assert.equal(govOnly[0]?.isVerificationStale, false);

    const cpoOnly = filterOfficialEvNetworks(sample, "all", "cpo_operator", asOfIso);
    assert.equal(cpoOnly.length, 1);
    assert.equal(cpoOnly[0]?.slug, "tata-power");
    assert.equal(cpoOnly[0]?.isVerificationStale, true);

    assert.equal(isPowerMapVerificationStale(null, asOfIso), true);
    assert.equal(isPowerMapVerificationStale("invalid-date", asOfIso), true);
    assert.equal(formatPowerMapVerifiedDate("2026-12-27T00:00:00Z"), "2026-12-27");
    assert.equal(formatPowerMapVerifiedDate(null), null);
    assert.equal(formatPowerMapVerifiedDate("invalid-date"), null);
  });
});
