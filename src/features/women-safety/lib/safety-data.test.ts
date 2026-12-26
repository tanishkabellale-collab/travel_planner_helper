import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SAFETY_OFFICIAL } from "../data/safety-official-data";

describe("Feature #2 Women-First Safety — data integrity & honesty", () => {
  it("contains no Travelerly brand leak or raw HTTP/scraper error jargon", () => {
    const serialized = JSON.stringify(SAFETY_OFFICIAL);
    assert.doesNotMatch(serialized, /Travelerly/i);
    assert.doesNotMatch(serialized, /HTTP 403|NOT OBTAINED|fetch failed/i);
  });

  it("includes unique all-India helplines with no duplicate numbers across national and local lists", () => {
    const nationalNumbers = SAFETY_OFFICIAL.national_helplines.map((h) => h.number);
    const localNumbers = SAFETY_OFFICIAL.helplines.map((h) => h.number);
    assert.equal(new Set(nationalNumbers).size, nationalNumbers.length);
    for (const num of localNumbers) {
      assert.ok(!nationalNumbers.includes(num), `Duplicate helpline number ${num}`);
    }
    assert.ok(nationalNumbers.includes("112"));
    assert.ok(nationalNumbers.includes("181"));
    assert.ok(nationalNumbers.includes("1930"));
  });

  it("flags Pune fire 104 conflict as needs_verification and keeps NCRB crime rows empty", () => {
    const puneFire = SAFETY_OFFICIAL.helplines.find((h) => h.id === "pune-fire");
    assert.equal(puneFire?.status, "needs_verification");
    assert.equal(SAFETY_OFFICIAL.crime_statistics.rows.length, 0);
    assert.equal(SAFETY_OFFICIAL.crime_statistics.status, "unknown");
  });
});
