import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  type CareOfficialFacility,
  filterAndSortOfficialCareFacilities,
  filterOfficialCareFacilities,
  formatOfficialVerifiedDate,
  isOfficialVerificationStale,
  parseCareOfficialFacilityTypeParam,
  parseCareOfficialLocationParams,
  parseCareOfficialStateParam,
} from "@/features/verified-care/lib/care-official";
import { buildCareDemoSearchParams } from "@/features/verified-care/lib/care-official-constants";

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

  it("validates facilityType and user location query params safely", () => {
    assert.equal(parseCareOfficialFacilityTypeParam(null), "all");
    assert.equal(parseCareOfficialFacilityTypeParam("aiims"), "aiims");
    assert.equal(parseCareOfficialFacilityTypeParam("district_hospital"), "district_hospital");
    assert.throws(() => parseCareOfficialFacilityTypeParam("private_clinic"));

    assert.equal(parseCareOfficialLocationParams(null, null), null);
    assert.deepEqual(parseCareOfficialLocationParams("19.076", "72.8777"), {
      lat: 19.076,
      lng: 72.8777,
    });
    assert.throws(() => parseCareOfficialLocationParams("19.076", null));
    assert.throws(() => parseCareOfficialLocationParams("99", "72.8777"));
    assert.throws(() => parseCareOfficialLocationParams("19.076", "abc"));
  });

  it("supports keyword search, facility type filter, distance sorting, and staleness flags", () => {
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
        sourceName: "AIIMS Nagpur Official Website",
        sourceUrl: "https://aiimsnagpur.edu.in/",
        verifiedAt: "2026-12-27T00:00:00Z",
        dataStatus: "verified",
      },
      {
        id: 1002,
        slug: "official-kem-hospital-mumbai-mh",
        name: "Seth G.S. Medical College & KEM Hospital",
        state: "maharashtra",
        district: "Mumbai City",
        area: "Parel",
        city: "Mumbai",
        address: "Parel, Mumbai",
        latitude: 19.0017,
        longitude: 72.8418,
        facilityType: "medical_college_hospital",
        ownershipType: "municipal",
        contactPhone: null,
        emergencyAvailable: null,
        officialWebsite: "https://www.kem.edu/",
        sourceName: "KEM Hospital Official Website (BMC)",
        sourceUrl: "https://www.kem.edu/",
        verifiedAt: "2025-01-01T00:00:00Z",
        dataStatus: "verified",
      },
    ];

    const asOfIso = "2026-12-30T00:00:00Z";

    // Keyword search
    const aiimsSearch = filterAndSortOfficialCareFacilities(sample, {
      query: "aiims",
      asOfIso,
    });
    assert.equal(aiimsSearch.length, 1);
    assert.equal(aiimsSearch[0]?.slug, "official-aiims-nagpur-mh");

    // Facility type filter
    const collegeOnly = filterAndSortOfficialCareFacilities(sample, {
      facilityType: "medical_college_hospital",
      asOfIso,
    });
    assert.equal(collegeOnly.length, 1);
    assert.equal(collegeOnly[0]?.slug, "official-kem-hospital-mumbai-mh");
    assert.equal(collegeOnly[0]?.isVerificationStale, true);

    // Distance sorting from Mumbai coordinates puts KEM Hospital first
    const byDistance = filterAndSortOfficialCareFacilities(sample, {
      userLocation: { lat: 19.076, lng: 72.8777 },
      asOfIso,
    });
    assert.equal(byDistance[0]?.slug, "official-kem-hospital-mumbai-mh");
    assert.ok((byDistance[0]?.distanceKm ?? 999) < (byDistance[1]?.distanceKm ?? 0));
    assert.equal(byDistance[1]?.isVerificationStale, false);

    // Verification date formatting & staleness edge cases
    assert.equal(isOfficialVerificationStale(null, asOfIso), true);
    assert.equal(isOfficialVerificationStale("invalid-date", asOfIso), true);
    assert.equal(formatOfficialVerifiedDate("2026-12-27T00:00:00Z"), "2026-12-27");
    assert.equal(formatOfficialVerifiedDate(null), null);
  });

  it("preserves official-panel and unrelated URL params when Demo Simulator filters change", () => {
    const initial = new URLSearchParams(
      "state=rajasthan&facilityType=aiims&officialQ=jodhpur&includeUnverified=1&utm_source=safar&q=skin&specialty=dermatology&maxBudget=1500",
    );

    const updated = buildCareDemoSearchParams(initial, {
      query: "cardio",
      specialtySlug: "cardiology",
      areaId: "baner",
      usingCustomGeo: true,
      coords: { lat: 18.559, lng: 73.7868 },
      radius: "25",
      budgetInput: "2000",
      includeUnknownFees: true,
      dayOffset: "0",
      timeSlot: "morning",
      verificationFilter: "verified",
    });

    assert.equal(updated.get("state"), "rajasthan");
    assert.equal(updated.get("facilityType"), "aiims");
    assert.equal(updated.get("officialQ"), "jodhpur");
    assert.equal(updated.get("includeUnverified"), "1");
    assert.equal(updated.get("utm_source"), "safar");
    assert.equal(updated.get("q"), "cardio");
    assert.equal(updated.get("specialty"), "cardiology");
    assert.equal(updated.get("area"), "baner");
    assert.equal(updated.get("lat"), "18.5590");
    assert.equal(updated.get("lng"), "73.7868");
    assert.equal(updated.get("radius"), "25");
    assert.equal(updated.get("maxBudget"), "2000");
    assert.equal(updated.get("includeUnknownFees"), "1");
    assert.equal(updated.get("day"), "0");
    assert.equal(updated.get("time"), "morning");
    assert.equal(updated.get("verification"), "verified");

    const cleared = buildCareDemoSearchParams(updated, {
      query: "",
      specialtySlug: "all",
      areaId: "pune-center",
      usingCustomGeo: false,
      coords: { lat: 18.5204, lng: 73.8567 },
      radius: "10",
      budgetInput: "",
      includeUnknownFees: false,
      dayOffset: "any",
      timeSlot: "any",
      verificationFilter: "all",
    });

    assert.equal(cleared.get("state"), "rajasthan");
    assert.equal(cleared.get("facilityType"), "aiims");
    assert.equal(cleared.get("officialQ"), "jodhpur");
    assert.equal(cleared.get("includeUnverified"), "1");
    assert.equal(cleared.get("utm_source"), "safar");
    assert.equal(cleared.get("q"), null);
    assert.equal(cleared.get("specialty"), null);
    assert.equal(cleared.get("lat"), null);
    assert.equal(cleared.get("maxBudget"), null);
  });
});
