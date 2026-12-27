import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DGCA_OTP_SUMMARY } from "../data/dgca-otp-summary";

describe("Feature #15 Flight & Baggage Assist — historical DGCA OTP dataset", () => {
  it("preserves exact ODbL-1.0 licence, official source link, and data period", () => {
    assert.equal(DGCA_OTP_SUMMARY.licence, "ODbL-1.0");
    assert.match(
      DGCA_OTP_SUMMARY.source_url,
      /^https:\/\/github\.com\/Vonter\/india-aviation-traffic/,
    );
    assert.deepEqual(DGCA_OTP_SUMMARY.data_period, ["2021-07-29", "2026-09-20"]);
    assert.ok(DGCA_OTP_SUMMARY.airlines.length >= 5);
  });

  it("includes only active carriers with valid 0–100 OTP percentages and no ML jargon", () => {
    for (const row of DGCA_OTP_SUMMARY.airlines) {
      assert.equal(row.active_recently, true);
      assert.ok(row.mean_otp_12m >= 0 && row.mean_otp_12m <= 100);
      assert.ok(row.latest_otp_pct >= 0 && row.latest_otp_pct <= 100);
      assert.ok(row.overall_days > 0);
      assert.ok(row.trend_6m.length > 0);
      for (const pt of row.trend_6m) {
        assert.ok(pt.otp_pct >= 0 && pt.otp_pct <= 100);
        assert.ok(pt.days > 0);
      }
    }
    const serialized = JSON.stringify(DGCA_OTP_SUMMARY);
    assert.doesNotMatch(serialized, /Model 3|Ridge|MAE/i);
  });
});
