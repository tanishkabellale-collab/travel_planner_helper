import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  filterOfficialEvNetworks,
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
});
