import { describe, expect, it } from "vitest";
import { evaluateFlightRights } from "@/lib/flights/rules";

describe("Stage 2 #15 DGCA flight rules — every branch", () => {
  it("denied boarding: alt flight within 1h gives no cash compensation", () => {
    const r = evaluateFlightRights({ incident: "denied_boarding", scope: "domestic", notice: "alt_within_1h" });
    expect(r.compensationRule).toContain("No financial compensation");
    expect(r.status).toBe("verified_official");
  });

  it("denied boarding: alt flight 1–24h caps at 200% / INR 10,000", () => {
    const r = evaluateFlightRights({ incident: "denied_boarding", scope: "domestic", notice: "alt_1h_to_24h" });
    expect(r.compensationRule).toContain("200%");
    expect(r.compensationRule).toContain("10,000");
  });

  it("denied boarding: alt flight >24h caps at 400% / INR 20,000", () => {
    const r = evaluateFlightRights({ incident: "denied_boarding", scope: "domestic", notice: "alt_gt_24h" });
    expect(r.compensationRule).toContain("400%");
    expect(r.compensationRule).toContain("20,000");
  });

  it("denied boarding: passenger declines alt flight gets full refund + 400% cap INR 20,000", () => {
    const r = evaluateFlightRights({ incident: "denied_boarding", scope: "international", notice: "passenger_declines_alt" });
    expect(r.entitlement).toContain("Full refund");
    expect(r.compensationRule).toContain("20,000");
  });

  it("cancellation: >=2w and 24h–2w offer alt/refund without extra cash", () => {
    expect(evaluateFlightRights({ incident: "cancellation", scope: "domestic", notice: "gt_2w" }).compensationRule).toContain("No additional");
    expect(evaluateFlightRights({ incident: "cancellation", scope: "domestic", notice: "24h_to_2w" }).compensationRule).toContain("No additional");
  });

  it("cancellation: <24h block time tiers INR 5,000 / 7,500 / 10,000", () => {
    expect(evaluateFlightRights({ incident: "cancellation", scope: "domestic", notice: "lt_24h", blockTimeHours: 1 }).compensationRule).toContain("5,000");
    expect(evaluateFlightRights({ incident: "cancellation", scope: "domestic", notice: "lt_24h", blockTimeHours: 2 }).compensationRule).toContain("7,500");
    expect(evaluateFlightRights({ incident: "cancellation", scope: "domestic", notice: "lt_24h", blockTimeHours: 3 }).compensationRule).toContain("10,000");
  });

  it("cancellation: force majeure and missing contact details waive compensation", () => {
    expect(evaluateFlightRights({ incident: "cancellation", scope: "domestic", notice: "lt_24h", extraordinaryCircumstance: true }).citation).toContain("3.3.4");
    expect(evaluateFlightRights({ incident: "cancellation", scope: "domestic", notice: "lt_24h", contactDetailsProvided: false }).citation).toContain("3.3.3");
  });

  it("delay: covers force majeure, >24h hotel, night >6h hotel, domestic >6h refund/alt, and meal thresholds", () => {
    expect(evaluateFlightRights({ incident: "delay", scope: "domestic", notice: "delay_2h_to_6h", extraordinaryCircumstance: true }).citation).toContain("3.4.4");
    expect(evaluateFlightRights({ incident: "delay", scope: "domestic", notice: "delay_gt_24h" }).entitlement).toContain("hotel");
    expect(evaluateFlightRights({ incident: "delay", scope: "domestic", notice: "delay_gt_6h_night" }).entitlement).toContain("hotel");
    expect(evaluateFlightRights({ incident: "delay", scope: "domestic", notice: "delay_gt_6h" }).citation).toContain("3.4.2");
    expect(evaluateFlightRights({ incident: "delay", scope: "domestic", notice: "delay_2h_to_6h", blockTimeHours: 2 }).entitlement).toContain("2 hours");
    expect(evaluateFlightRights({ incident: "delay", scope: "domestic", notice: "delay_2h_to_6h", blockTimeHours: 4 }).entitlement).toContain("3 hours");
    expect(evaluateFlightRights({ incident: "delay", scope: "international", notice: "delay_2h_to_6h", blockTimeHours: 7 }).entitlement).toContain("4 hours");
  });

  it("downgrade: domestic 75%; international 30% / 50% / 75% by distance", () => {
    expect(evaluateFlightRights({ incident: "downgrade", scope: "domestic", notice: "lt_24h" }).title).toContain("75%");
    expect(evaluateFlightRights({ incident: "downgrade", scope: "international", notice: "lt_24h", distanceKm: 1200 }).title).toContain("30%");
    expect(evaluateFlightRights({ incident: "downgrade", scope: "international", notice: "lt_24h", distanceKm: 2500 }).title).toContain("50%");
    expect(evaluateFlightRights({ incident: "downgrade", scope: "international", notice: "lt_24h", distanceKm: 5000 }).title).toContain("75%");
  });

  it("refund: credit card 7d, cash immediate, agent 21 working days, 48h look-in, 24h name fix", () => {
    expect(evaluateFlightRights({ incident: "refund", scope: "domestic", notice: "card_refund" }).entitlement).toContain("7 days");
    expect(evaluateFlightRights({ incident: "refund", scope: "domestic", notice: "cash_refund" }).entitlement).toContain("immediately");
    expect(evaluateFlightRights({ incident: "refund", scope: "domestic", notice: "agent_refund" }).entitlement).toContain("21 working days");
    expect(evaluateFlightRights({ incident: "refund", scope: "domestic", notice: "lookin_48h" }).citation).toContain("3(e)");
    expect(evaluateFlightRights({ incident: "refund", scope: "domestic", notice: "name_error_24h" }).citation).toContain("3(l)");
  });

  it("baggage: flags international Montreal limit needs_verification and domestic unknown", () => {
    expect(evaluateFlightRights({ incident: "baggage", scope: "international", notice: "bag_lost_or_damaged" }).status).toBe("needs_verification");
    expect(evaluateFlightRights({ incident: "baggage", scope: "domestic", notice: "bag_lost_or_damaged" }).status).toBe("unknown");
  });
});
