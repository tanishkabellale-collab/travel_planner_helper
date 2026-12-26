import { describe, expect, it } from "vitest";
import {
  INSURANCE_OFFICIAL,
  PAYMENTS_OFFICIAL,
  SAFETY_OFFICIAL,
} from "@/lib/official-data/loader";

describe("Stage 2 #12, #17, #2 official data integrity", () => {
  it("#12 Payments keeps verified HDFC/ICICI schedules, RBI LRS 250k, and honest unknown FX/UPI/TCS", () => {
    expect(PAYMENTS_OFFICIAL.lrs.annual_limit_usd).toBe(250000);
    expect(PAYMENTS_OFFICIAL.lrs.status).toBe("verified_official");
    const hdfc = PAYMENTS_OFFICIAL.bank_charges.find((b) => b.id === "hdfc-debit-standard");
    const icici = PAYMENTS_OFFICIAL.bank_charges.find((b) => b.id === "icici-debit-standard");
    const sbi = PAYMENTS_OFFICIAL.bank_charges.find((b) => b.id === "sbi-travelcard");
    expect(hdfc?.dcc_markup_pct).toBe(1);
    expect(icici?.dcc_markup_pct).toBe(3.5);
    expect(sbi?.status).toBe("unknown");
    expect(PAYMENTS_OFFICIAL.reference_rates.currency_pairs).toHaveLength(0);
    expect(PAYMENTS_OFFICIAL.tcs.threshold_inr).toBeNull();
    expect(PAYMENTS_OFFICIAL.upi_global.countries).toHaveLength(0);
  });

  it("#17 Insurance has 3 full official policy wordings with UINs and zero premium estimates", () => {
    expect(INSURANCE_OFFICIAL.policies.length).toBe(3);
    for (const p of INSURANCE_OFFICIAL.policies) {
      expect(p.uin).toBeTruthy();
      expect(p.status).toBe("verified_official");
      expect(p.source_url.startsWith("https://")).toBe(true);
    }
    const bajaj = INSURANCE_OFFICIAL.policies.find((p) => p.id === "bajaj-travel-ace");
    const tata = INSURANCE_OFFICIAL.policies.find((p) => p.id === "tata-aig-international");
    expect(bajaj?.free_look_period).toContain("15 days");
    expect(tata?.free_look_period).toContain("30 days");
  });

  it("#2 Safety includes verified 112/181/1091, flags fire 104 conflict, and has 0 NCRB rows", () => {
    expect(SAFETY_OFFICIAL.helplines.some((h) => h.number === "112" && h.status === "verified_official")).toBe(true);
    expect(SAFETY_OFFICIAL.helplines.some((h) => h.number === "181" && h.status === "verified_official")).toBe(true);
    expect(SAFETY_OFFICIAL.helplines.some((h) => h.number === "1091" && h.status === "verified_official")).toBe(true);
    expect(SAFETY_OFFICIAL.helplines.find((h) => h.id === "pune-fire")?.status).toBe("needs_verification");
    expect(SAFETY_OFFICIAL.crime_statistics.rows).toHaveLength(0);
    expect(SAFETY_OFFICIAL.crime_statistics.status).toBe("unknown");
  });
});
