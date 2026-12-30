import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PAYMENTS_OFFICIAL } from "../data/payments-official-data";

describe("Feature #12 Currency & Payment Helper — official data & hygiene", () => {
  it("contains zero raw scraper/HTTP/CAPTCHA/robots.txt jargon", () => {
    const serialized = JSON.stringify(PAYMENTS_OFFICIAL);
    assert.doesNotMatch(serialized, /CAPTCHA|robots\.txt|HTTP 403|NOT OBTAINED|did NOT scrape/i);
  });

  it("includes verified 2026 ITD TCS Section 206C(1G) threshold and RBI LRS limit", () => {
    assert.equal(PAYMENTS_OFFICIAL.lrs.annual_limit_usd, 250000);
    assert.equal(PAYMENTS_OFFICIAL.lrs.status, "verified_official");
    assert.equal(PAYMENTS_OFFICIAL.tcs.threshold_inr, 1000000);
    assert.equal(PAYMENTS_OFFICIAL.tcs.status, "verified_official");
    assert.match(PAYMENTS_OFFICIAL.tcs.note, /206C\(1G\)/);
  });

  it("includes AED in reference currency pairs alongside HDFC/ICICI official fees", () => {
    assert.ok(PAYMENTS_OFFICIAL.reference_rates.currency_pairs.includes("AED"));
    const hdfc = PAYMENTS_OFFICIAL.bank_charges.find((b) => b.id === "hdfc-debit-standard");
    const icici = PAYMENTS_OFFICIAL.bank_charges.find((b) => b.id === "icici-debit-standard");
    const sbi = PAYMENTS_OFFICIAL.bank_charges.find((b) => b.id === "sbi-travelcard");
    assert.equal(hdfc?.dcc_markup_pct, 1);
    assert.equal(icici?.dcc_markup_pct, 3.5);
    assert.equal(sbi?.forex_markup_pct, 3);
    assert.equal(sbi?.status, "verified_official");
    assert.equal(sbi?.source_url, "https://www.sbitravelcard.com/media/227771/fees-limits.pdf");
    assert.equal(PAYMENTS_OFFICIAL.upi_global.status, "verified_official");
    assert.equal(PAYMENTS_OFFICIAL.upi_global.countries.length, 11);
    assert.ok(PAYMENTS_OFFICIAL.upi_global.countries.includes("Cambodia"));
    assert.ok(PAYMENTS_OFFICIAL.upi_global.countries.includes("Greece"));
    assert.ok(PAYMENTS_OFFICIAL.upi_global.countries.includes("Maldives"));
  });
});
