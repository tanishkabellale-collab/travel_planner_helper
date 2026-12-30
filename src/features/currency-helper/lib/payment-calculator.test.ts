import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  compareBankCardFees,
  estimateDccComparison,
  estimateTcs206C1G,
  TCS_THRESHOLD_INR,
} from "./payment-calculator";

describe("Feature #12 Currency & Payments — card fee comparison & TCS 206C(1G)", () => {
  it("compares HDFC, ICICI, and SBI fees accurately including DCC, ATM, and 18% GST", () => {
    const res = compareBankCardFees({
      baseInr: 10000,
      includeDcc: true,
      includeAtm: true,
      includeGst: true,
      gstPct: 18,
    });
    assert.equal(res.length, 3);
    const hdfc = res.find((r) => r.id === "hdfc-debit-standard");
    const icici = res.find((r) => r.id === "icici-debit-standard");
    const sbi = res.find((r) => r.id === "sbi-travelcard");
    assert.ok(hdfc && icici && sbi);
    // HDFC: 350 + 100 + 125 = 575, GST 18% = 103.50, total = 678.50
    assert.equal(hdfc.totalFeeInr, 678.5);
    // ICICI: 350 + 350 + 125 = 825, GST 18% = 148.50, total = 973.50
    assert.equal(icici.totalFeeInr, 973.5);
    // SBI: 300 cross-currency, GST 18% = 54, total = 354
    assert.equal(sbi.totalFeeInr, 354);
  });

  it("handles Section 206C(1G) threshold boundaries across all four purposes", () => {
    assert.equal(TCS_THRESHOLD_INR, 1_000_000);
    assert.equal(estimateTcs206C1G({ purpose: "education_medical", amountInr: 1_000_000 }).tcsInr, 0);
    assert.equal(estimateTcs206C1G({ purpose: "education_medical", amountInr: 1_200_000 }).tcsInr, 10_000);
    assert.equal(
      estimateTcs206C1G({ purpose: "education_medical", amountInr: 1_200_000, hasPan: false }).tcsInr,
      20_000,
    );
    assert.equal(estimateTcs206C1G({ purpose: "education_loan_80e", amountInr: 2_500_000 }).tcsInr, 0);
    assert.equal(estimateTcs206C1G({ purpose: "other_lrs", amountInr: 1_500_000 }).tcsInr, 100_000);
    // Tour package ₹12L: 5% on ₹10L (50k) + 20% on ₹2L (40k) = ₹90,000
    assert.equal(estimateTcs206C1G({ purpose: "tour_package", amountInr: 1_200_000 }).tcsInr, 90_000);
  });

  it("compares paying in local currency vs merchant DCC honestly with GST", () => {
    const cmp = estimateDccComparison({
      baseInr: 10_000,
      bankForexMarkupPct: 3.5,
      bankDccMarkupPct: 3.5,
      merchantSpreadPct: 4.0,
      includeGst: true,
    });
    assert.ok(cmp.dccTotalInr > cmp.localCurrencyTotalInr);
    assert.equal(cmp.localCurrencyTotalInr, 10_413);
    assert.ok(cmp.extraCostInr > 400);
  });
});
