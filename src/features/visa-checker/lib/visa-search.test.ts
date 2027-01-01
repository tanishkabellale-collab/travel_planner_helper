import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filterCountryOptions, POPULAR_COUNTRIES_BY_MODE } from "./visa-search";

describe("Feature #14 Visa & Entry — searchable destination filter", () => {
  it("prioritizes prefix matches over substring matches and handles blank queries", () => {
    const options = ["South Africa", "Japan", "Argentina", "Singapore", "India"];
    assert.deepEqual(filterCountryOptions(options, ""), options);
    assert.deepEqual(filterCountryOptions(options, "s"), ["South Africa", "Singapore"]);
    assert.deepEqual(filterCountryOptions(options, "in"), ["India", "Argentina", "Singapore"]);
    assert.deepEqual(filterCountryOptions(options, "atlantis"), []);
  });

  it("provides popular quick-picks for every mode", () => {
    assert.ok(POPULAR_COUNTRIES_BY_MODE.outbound.length >= 4);
    assert.ok(POPULAR_COUNTRIES_BY_MODE.inbound.length >= 4);
    assert.equal(POPULAR_COUNTRIES_BY_MODE.domestic.length, 3);
  });
});
