import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  type CareOfficialFacility,
  filterOfficialCareFacilities,
  parseCareOfficialStateParam,
} from "@/features/verified-care/lib/care-official";

describe("Verified Care official 6-state government facilities", () => {
  it("parses valid state query params and rejects invalid states", () => {
    assert.equal(parseCareOfficialStateParam(null), "all");
    assert.equal(parseCareOfficialStateParam("maharashtra"), "maharashtra");
    assert.equal(parseCareOfficialStateParam("kerala"), "kerala");
    assert.throws(() => parseCareOfficialStateParam("goa"));
  });

  it("filters official facilities strictly by state", () => {
    const sample: CareOfficialFacility[] = [
      {
        id: 1001,
        slug: "official-aiims-nagpur-mh",
        name: "AIIMS Nagpur",
        state: "maharashtra",
        district: "Nagpur",
        area: "MIHAN",
        city: "Nagpur",
        address: "MIHAN, Nagpur",
        latitude: 21.0386,
        longitude: 79.0238,
        facilityType: "aiims",
        ownershipType: "autonomous_govt",
        contactPhone: null,
        emergencyAvailable: null,
        officialWebsite: "https://aiimsnagpur.edu.in/",
        sourceName: "AIIMS Nagpur",
        sourceUrl: "https://aiimsnagpur.edu.in/",
        verifiedAt: "2026-12-27T00:00:00Z",
        dataStatus: "verified",
      },
      {
        id: 1051,
        slug: "official-gmc-thiruvananthapuram-kl",
        name: "GMC Thiruvananthapuram",
        state: "kerala",
        district: "Thiruvananthapuram",
        area: "Medical College PO",
        city: "Thiruvananthapuram",
        address: "Ulloor, Thiruvananthapuram",
        latitude: 8.5238,
        longitude: 76.9258,
        facilityType: "medical_college_hospital",
        ownershipType: "government",
        contactPhone: null,
        emergencyAvailable: null,
        officialWebsite: "https://tmc.kerala.gov.in/",
        sourceName: "GMC Thiruvananthapuram",
        sourceUrl: "https://tmc.kerala.gov.in/",
        verifiedAt: "2026-12-27T00:00:00Z",
        dataStatus: "verified",
      },
    ];

    assert.equal(filterOfficialCareFacilities(sample, "all").length, 2);
    assert.equal(filterOfficialCareFacilities(sample, "maharashtra").length, 1);
    assert.equal(filterOfficialCareFacilities(sample, "kerala").length, 1);
    assert.equal(filterOfficialCareFacilities(sample, "assam").length, 0);
  });

  it("seed SQL contains 60 unique official hospitals (10 per state) with zero fake doctors/fees/demo overwrites", () => {
    const migrationSql = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/202612270003_verified_care_official_multistate.sql",
      ),
      "utf8",
    );
    assert.match(migrationSql, /drop constraint if exists/i);
    assert.doesNotMatch(migrationSql, /state text[^;]*default\s+'maharashtra'/i);

    const seedSql = readFileSync(
      resolve(process.cwd(), "supabase/seed_verified_care_official.sql"),
      "utf8",
    );
    const slugs = [...seedSql.matchAll(/\(10\d{2},\s*'(official-[a-z0-9-]+)'/g)].map((m) => m[1]);
    assert.equal(slugs.length, 60);
    assert.equal(new Set(slugs).size, 60);
    assert.match(seedSql, /where care_facilities\.is_synthetic = false/i);
    assert.doesNotMatch(seedSql, /insert into public\.care_doctors/i);
    assert.doesNotMatch(seedSql, /insert into public\.care_fees/i);
    assert.doesNotMatch(seedSql, /insert into public\.care_availability/i);

    for (const st of [
      "maharashtra",
      "assam",
      "uttar-pradesh",
      "rajasthan",
      "himachal-pradesh",
      "kerala",
    ]) {
      const count = [...seedSql.matchAll(new RegExp(`'${st}',\\s*'`, "g"))].length;
      assert.equal(count, 10, `Expected 10 hospitals for ${st}, found ${count}`);
    }
  });
});
