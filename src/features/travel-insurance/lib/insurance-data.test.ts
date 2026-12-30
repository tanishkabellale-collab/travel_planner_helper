import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { INSURANCE_OFFICIAL } from "../data/insurance-official-data";

describe("Feature #17 Travel Insurance — official policy wordings & hygiene", () => {
  it("contains zero scraper/robots.txt/HTTP jargon or invented premium estimates", () => {
    const serialized = JSON.stringify(INSURANCE_OFFICIAL);
    assert.doesNotMatch(
      serialized,
      /robots\.txt|Disallow:|HTTP 200|HTTP 403|NOT OBTAINED|CAPTCHA/i,
    );
    assert.doesNotMatch(serialized, /Rs\.\s*\d+\s*\/\s*day|premium\s*[:=]\s*₹/i);
  });

  it("includes 9 real insurer wordings/CIS with HTTPS links and flags older/UAT/CIS copies as needs_verification", () => {
    assert.equal(INSURANCE_OFFICIAL.policies.length, 9);
    for (const policy of INSURANCE_OFFICIAL.policies) {
      assert.match(policy.source_url, /^https:\/\//);
      assert.ok(policy.covered_highlights.length >= 3);
      assert.ok(policy.key_exclusions.length >= 2);
      assert.ok(policy.pre_existing_lookback.length > 0);
    }

    const chola = INSURANCE_OFFICIAL.policies.find((p) => p.id === "chola-ms-global-travel");
    assert.ok(chola);
    assert.equal(chola.uin, "CHOTIOP26037V012526");
    assert.equal(chola.irdai_reg_no, "123");
    assert.equal(chola.status, "verified_official");
    assert.match(chola.free_look_period, /30 days/i);

    const niva = INSURANCE_OFFICIAL.policies.find((p) => p.id === "niva-bupa-travelassure");
    assert.ok(niva);
    assert.equal(niva.uin, "NBHTIOP26043V022526");
    assert.equal(niva.status, "verified_official");
    assert.match(niva.pre_existing_lookback, /48 months/i);

    const star = INSURANCE_OFFICIAL.policies.find((p) => p.id === "star-health-travel-protect");
    assert.ok(star);
    assert.equal(star.uin, "IRDA/NL-HLT/SHAI/P-T/V.I/140/13-14");
    assert.equal(star.status, "needs_verification");

    const newIndia = INSURANCE_OFFICIAL.policies.find(
      (p) => p.id === "new-india-overseas-travel-ease",
    );
    assert.ok(newIndia);
    assert.equal(newIndia.uin, "NIATIO22220V012122");
    assert.equal(newIndia.status, "verified_official");
    assert.match(newIndia.pre_existing_lookback, /48 months/i);

    const sbi = INSURANCE_OFFICIAL.policies.find((p) => p.id === "sbi-general-travel");
    assert.ok(sbi);
    assert.equal(sbi.uin, "IRDA/HLT/SBIGI/P-T/V.11/36/16-17");
    assert.equal(sbi.status, "needs_verification");
    assert.match(sbi.pre_existing_lookback, /48 months/i);

    const reliance = INSURANCE_OFFICIAL.policies.find((p) => p.id === "reliance-general-schengen");
    assert.ok(reliance);
    assert.equal(reliance.status, "needs_verification");
    assert.match(reliance.uin, /U66603MH2000PLC128300/);
    assert.match(reliance.free_look_period, /Not stated in this PDF/i);
  });

  it("uses official IRDAI Bima Bharosa escalation link", () => {
    assert.equal(
      INSURANCE_OFFICIAL.regulator.bima_bharosa_url,
      "https://bimabharosa.irdai.gov.in/",
    );
    assert.equal(INSURANCE_OFFICIAL.regulator.irdai_url, "https://irdai.gov.in/");
  });
});
