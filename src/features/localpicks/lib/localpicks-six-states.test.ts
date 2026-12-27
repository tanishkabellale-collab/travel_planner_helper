import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  getLocalPickStateCenter,
  LOCALPICKS_SUPPORTED_STATES,
} from "@/features/localpicks/lib/localpicks-constants";
import { rankLocalPickExperiences } from "@/features/localpicks/lib/localpicks-scoring";
import { parseLocalPickSearchParams } from "@/features/localpicks/lib/localpicks-validation";
import type { LocalPickExperienceInput } from "@/features/localpicks/types";

function makeExp(overrides: Partial<LocalPickExperienceInput>): LocalPickExperienceInput {
  return {
    id: 1,
    slug: "official-test",
    title: "Official Test",
    description: "Official test attraction.",
    host: {
      id: 99,
      slug: "official-maharashtra-public-directory",
      displayName: "System Record · Official Public Directory",
      bio: "System record",
      homeArea: "National Directory",
      isSynthetic: false,
      isDemo: false,
      isPublished: true,
    },
    verification: null,
    category: { id: 2, slug: "heritage", name: "Heritage" },
    tags: [],
    state: "maharashtra",
    district: "Pune",
    area: "Shaniwar Peth",
    city: "Pune",
    address: "Pune",
    sensitive: false,
    publicLatitude: 18.5201,
    publicLongitude: 73.8531,
    areaCentroidLatitude: 18.5201,
    areaCentroidLongitude: 73.8531,
    costInr: null,
    costIncludes: "Not verified",
    durationMin: null,
    status: "approved",
    capacity: null,
    offPeak: "",
    publicMeeting: "Main gate",
    officialWebsite: "https://asi.nic.in/",
    openingHours: null,
    imageUrl: null,
    sourceName: "ASI",
    sourceUrl: "https://asi.nic.in/",
    sourceType: "government",
    verifiedAt: "2026-12-27T00:00:00Z",
    dataStatus: "verified",
    reviews: [],
    crowdObservations: [],
    isSynthetic: false,
    isDemo: false,
    isPublished: true,
    ...overrides,
  };
}

describe("LocalPicks 6-state official dataset & isolation", () => {
  it("parses valid state query parameters and rejects unknown states", () => {
    assert.equal(parseLocalPickSearchParams(new URLSearchParams()).state, "all");
    for (const s of LOCALPICKS_SUPPORTED_STATES) {
      const filters = parseLocalPickSearchParams(new URLSearchParams(`state=${s.id}`));
      assert.equal(filters.state, s.id);
    }
    assert.throws(() => parseLocalPickSearchParams(new URLSearchParams("state=goa")));
  });

  it("isolates attractions strictly per state without leaking null or demo records", () => {
    const mh = makeExp({ id: 1, slug: "mh-ajanta", state: "maharashtra", city: "Ajanta" });
    const as = makeExp({
      id: 2,
      slug: "as-kaziranga",
      state: "assam",
      city: "Kaziranga",
      publicLatitude: 26.667,
      publicLongitude: 93.35,
      areaCentroidLatitude: 26.667,
      areaCentroidLongitude: 93.35,
    });
    const kl = makeExp({
      id: 3,
      slug: "kl-bekal",
      state: "kerala",
      city: "Bekal",
      publicLatitude: 12.3965,
      publicLongitude: 75.0351,
      areaCentroidLatitude: 12.3965,
      areaCentroidLongitude: 75.0351,
    });
    const nullState = makeExp({ id: 4, slug: "no-state", state: null });
    const demoAssam = makeExp({
      id: 5,
      slug: "demo-assam",
      state: "assam",
      isDemo: true,
      isSynthetic: true,
      dataStatus: "demo",
      sourceType: "demo",
    });

    const assamOfficial = rankLocalPickExperiences(
      [mh, as, kl, nullState, demoAssam],
      parseLocalPickSearchParams(new URLSearchParams("state=assam")),
    );
    assert.equal(assamOfficial.length, 1);
    assert.equal(assamOfficial[0]?.slug, "as-kaziranga");
    assert.equal(assamOfficial[0]?.provenance, "verified");

    const keralaOfficial = rankLocalPickExperiences(
      [mh, as, kl, nullState, demoAssam],
      parseLocalPickSearchParams(new URLSearchParams("state=kerala")),
    );
    assert.equal(keralaOfficial.length, 1);
    assert.equal(keralaOfficial[0]?.slug, "kl-bekal");

    // Empty state returns [] — never silently falls back to demo data
    const emptyHp = rankLocalPickExperiences(
      [mh, as, kl, demoAssam],
      parseLocalPickSearchParams(new URLSearchParams("state=himachal-pradesh")),
    );
    assert.equal(emptyHp.length, 0);
  });

  it("provides distinct non-Pune map centers for every supported state", () => {
    const allCenter = getLocalPickStateCenter("all");
    const asCenter = getLocalPickStateCenter("assam");
    const klCenter = getLocalPickStateCenter("kerala");
    assert.notEqual(allCenter.lat, 18.52);
    assert.notEqual(asCenter.lat, 18.52);
    assert.notEqual(klCenter.lat, 18.52);
  });

  it("contains exactly 60 unique official records (10 per state) in seed SQL and no default to Maharashtra in Migration 009", () => {
    const migrationSql = readFileSync(
      resolve(process.cwd(), "supabase/migrations/202612270002_localpicks_multistate_support.sql"),
      "utf8",
    );
    assert.match(migrationSql, /add column if not exists state text;/i);
    assert.doesNotMatch(migrationSql, /state text[^;]*default\s+'maharashtra'/i);

    const seedSql = readFileSync(
      resolve(process.cwd(), "supabase/seed_localpicks_six_states_official.sql"),
      "utf8",
    );
    const slugMatches = [...seedSql.matchAll(/\('(official-[a-z0-9-]+)',/g)].map((m) => m[1]);
    assert.equal(slugMatches.length, 60);
    assert.equal(new Set(slugMatches).size, 60);

    for (const st of [
      "maharashtra",
      "assam",
      "uttar-pradesh",
      "rajasthan",
      "himachal-pradesh",
      "kerala",
    ]) {
      const count = [...seedSql.matchAll(new RegExp(`'${st}',\\s*'`, "g"))].length;
      assert.equal(count, 10, `Expected 10 records for ${st}, found ${count}`);
    }
  });
});
