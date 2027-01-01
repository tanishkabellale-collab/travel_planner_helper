import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkRateLimit } from "./api-rate-limit";

describe("Dhruv shared API rate limiter", () => {
  it("allows requests up to limit and returns 429 headers once exceeded", () => {
    const scope = `test-${Date.now()}`;
    const makeReq = () =>
      new Request("https://safargo.example/api/flights/rights", {
        headers: { "x-forwarded-for": "203.0.113.42" },
      });

    const first = checkRateLimit(makeReq(), scope, 2, 10_000);
    assert.equal(first.allowed, true);
    assert.equal(first.remaining, 1);
    assert.equal(first.headers["X-RateLimit-Limit"], "2");

    const second = checkRateLimit(makeReq(), scope, 2, 10_000);
    assert.equal(second.allowed, true);
    assert.equal(second.remaining, 0);

    const third = checkRateLimit(makeReq(), scope, 2, 10_000);
    assert.equal(third.allowed, false);
    assert.equal(third.remaining, 0);
    assert.ok(Number(third.headers["Retry-After"]) >= 1);
  });
});
