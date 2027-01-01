import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CURATED_VISAS,
  DEFAULT_VISA_QUERY,
  decodeHtmlEntities,
  formatVisaCheckedDate,
  INDIA_EVISA_FEES,
  isVisaRecordStale,
  lookupVisaChecklist,
  MEA_OUTBOUND,
  parseVisaQueryParams,
  serializeVisaQueryParams,
  VISA_RULES_STALE_DAYS,
  validateVisaQueryInput,
} from "../index";

describe("Feature #14 Visa & Entry Requirements — dataset counts & outbound lookup", () => {
  it("loads exact MEA outbound (122), MHA India e-Visa (172), and curated (5) counts", () => {
    assert.equal(MEA_OUTBOUND.length, 122);
    assert.equal(INDIA_EVISA_FEES.length, 172);
    assert.equal(CURATED_VISAS.length, 5);
  });

  it("returns verified UK Standard Visitor tourism fee and downgrades UK business to needs_verification", () => {
    const ukTourism = lookupVisaChecklist("outbound", "United Kingdom", "tourism");
    assert.ok(ukTourism);
    assert.equal(ukTourism.status, "verified_official");
    assert.match(ukTourism.feeDisplay, /135/);
    assert.equal(ukTourism.sourceUrl, "https://www.gov.uk/standard-visitor");

    const ukBusiness = lookupVisaChecklist("outbound", "United Kingdom", "business");
    assert.ok(ukBusiness);
    assert.equal(ukBusiness.status, "needs_verification");
    assert.match(ukBusiness.feeDisplay, /Unknown/i);
  });

  it("prioritizes curated Singapore over MEA, preserves 96h VFTF remarks and Unknown fee", () => {
    const singapore = lookupVisaChecklist("outbound", "Singapore", "tourism");
    assert.ok(singapore);
    assert.equal(singapore.id, "sg-entry-india");
    assert.equal(singapore.status, "verified_official");
    assert.match(singapore.feeDisplay, /^Unknown/);
    assert.match(singapore.officialRemarks, /96-hour Visa Free Transit Facility/i);
    assert.doesNotMatch(singapore.feeDisplay, /SGD\s*\d+/i);
  });

  it("handles MEA verified and unknown entries, decodes HTML entities, and downgrades MEA business/medical", () => {
    const angola = lookupVisaChecklist("outbound", "Angola", "tourism");
    assert.ok(angola);
    assert.equal(angola.status, "verified_official");
    assert.equal(angola.entryTypeDisplay, "Visa on arrival");

    const angolaBusiness = lookupVisaChecklist("outbound", "Angola", "business");
    assert.ok(angolaBusiness);
    assert.equal(angolaBusiness.status, "needs_verification");

    const albania = lookupVisaChecklist("outbound", "Albania", "tourism");
    assert.ok(albania);
    assert.equal(albania.status, "unknown");
    assert.equal(albania.entryTypeDisplay, "Blank on MEA table");
    assert.match(albania.officialRemarks, /^Unknown$/);

    const armenia = lookupVisaChecklist("outbound", "Armenia", "tourism");
    assert.ok(armenia);
    assert.doesNotMatch(armenia.officialRemarks, /&rsquo;/);
    assert.match(armenia.officialRemarks, /applicant’s/i);
    assert.equal(decodeHtmlEntities("A&rsquo;s &amp; B&#39;s"), "A’s & B's");
  });
});

describe("Feature #14 Visa & Entry Requirements — inbound India e-Visa", () => {
  it("returns verified India e-Visa fee schedules for Japan, UK, and Angola", () => {
    const japan = lookupVisaChecklist("inbound", "Japan", "tourism");
    assert.ok(japan);
    assert.equal(japan.status, "verified_official");
    assert.match(japan.feeDisplay, /\$25/);

    const uk = lookupVisaChecklist("inbound", "United Kingdom (UK)", "tourism");
    assert.ok(uk);
    assert.equal(uk.status, "verified_official");
    assert.match(uk.feeDisplay, /5y: \$484/);

    const angola = lookupVisaChecklist("inbound", "Angola", "business");
    assert.ok(angola);
    assert.equal(angola.status, "verified_official");
    assert.match(angola.feeDisplay, /US \$0/);
  });

  it("flags Bangladesh missing e-Tourist fee as Unknown + needs_verification without guessing", () => {
    const bangladeshTourism = lookupVisaChecklist("inbound", "Bangladesh", "tourism");
    assert.ok(bangladeshTourism);
    assert.equal(bangladeshTourism.status, "needs_verification");
    assert.equal(bangladeshTourism.feeDisplay, "Unknown");
    assert.ok(bangladeshTourism.safarGoNotes.some((note) => note.includes("Bangladesh")));
  });
});

describe("Feature #14 Visa & Entry Requirements — domestic ILP & validation", () => {
  it("supports Nagaland, Arunachal Pradesh, and Mizoram ILP portals and rejects unindexed states", () => {
    for (const stateName of ["Nagaland", "Arunachal Pradesh", "Mizoram"]) {
      const res = lookupVisaChecklist("domestic", stateName, "tourism");
      assert.ok(res);
      assert.equal(res.status, "needs_verification");
      assert.match(res.feeDisplay, /^Unknown/);
      assert.match(res.sourceUrl, /^https:\/\//);
    }

    assert.equal(lookupVisaChecklist("domestic", "Manipur", "tourism"), null);
    assert.equal(lookupVisaChecklist("domestic", "Maharashtra", "tourism"), null);
  });

  it("validates inputs, handles unmatched destinations, and sanitizes malformed URL params", () => {
    assert.throws(
      () =>
        validateVisaQueryInput({
          mode: "invalid" as never,
          country: "Japan",
          purpose: "tourism",
        }),
      RangeError,
    );
    assert.throws(
      () =>
        validateVisaQueryInput({
          mode: "outbound",
          country: "   ",
          purpose: "tourism",
        }),
      RangeError,
    );
    assert.throws(
      () =>
        validateVisaQueryInput({
          mode: "outbound",
          country: "Japan",
          purpose: "work" as never,
        }),
      RangeError,
    );

    assert.equal(lookupVisaChecklist("invalid" as never, "Japan", "tourism"), null);
    assert.equal(lookupVisaChecklist("outbound", "Japan", "work" as never), null);
    assert.equal(lookupVisaChecklist("outbound", "Atlantis", "tourism"), null);

    const parsedMalformed = parseVisaQueryParams(
      new URLSearchParams("mode=space&country=Atlantis&purpose=work"),
    );
    assert.equal(parsedMalformed.hadInvalidParams, true);
    assert.deepEqual(parsedMalformed.input, DEFAULT_VISA_QUERY);

    const serialized = serializeVisaQueryParams({
      mode: "inbound",
      country: "Japan",
      purpose: "medical",
    });
    assert.equal(serialized.get("mode"), "inbound");
    assert.equal(serialized.get("country"), "Japan");
    assert.equal(serialized.get("purpose"), "medical");
  });
});

describe("Feature #14 Visa & Entry Requirements — 30-day freshness boundaries", () => {
  it("treats <=30 days as current and >30 days, null, or malformed timestamps as stale", () => {
    const baseMs = new Date("2026-12-26T14:03:08.495Z").getTime();

    const exact30 = isVisaRecordStale(
      "2026-12-26T14:03:08.495Z",
      VISA_RULES_STALE_DAYS,
      baseMs + 30 * 24 * 60 * 60 * 1000,
    );
    assert.equal(exact30.stale, false);
    assert.equal(exact30.ageDays, 30);

    const day31 = isVisaRecordStale(
      "2026-12-26T14:03:08.495Z",
      VISA_RULES_STALE_DAYS,
      baseMs + 31 * 24 * 60 * 60 * 1000,
    );
    assert.equal(day31.stale, true);
    assert.equal(day31.ageDays, 31);

    assert.equal(isVisaRecordStale(null, VISA_RULES_STALE_DAYS, baseMs).stale, true);
    assert.equal(isVisaRecordStale("not-a-real-date", VISA_RULES_STALE_DAYS, baseMs).stale, true);
    assert.equal(formatVisaCheckedDate(null), "Not verified / Unknown");
    assert.equal(formatVisaCheckedDate("bad-iso"), "Not verified / Unknown");
  });
});
