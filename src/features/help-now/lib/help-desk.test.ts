import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getEscalationGuidance,
  INDIA_EMERGENCY_NUMBERS,
  OFFICIAL_CONSULAR_PORTALS,
} from "./help-desk";

describe("Feature #20 Help Now / Emergency Support — deterministic guidance", () => {
  it("flags urgent safety/medical/theft incidents and never claims live dispatch", () => {
    const med = getEscalationGuidance("medical_emergency", "low");
    assert.equal(med.isUrgent, true);
    assert.match(med.disclaimer, /does not dispatch/i);
    assert.ok(med.links.some((l) => l.href === "/features/verified-care"));

    const other = getEscalationGuidance("lost_belongings", "low");
    assert.equal(other.isUrgent, false);
  });

  it("includes deduplicated official India emergency numbers and HTTPS consular portals", () => {
    const nums = INDIA_EMERGENCY_NUMBERS.map((n) => n.number);
    assert.equal(new Set(nums).size, nums.length);
    for (const expected of ["112", "181", "1930", "1363", "139", "108"]) {
      assert.ok(nums.includes(expected));
    }
    assert.ok(OFFICIAL_CONSULAR_PORTALS.every((p) => p.url.startsWith("https://")));
  });
});
