/**
 * Feature #8 — Negotiation Range Helper & Feature #7 Budget Integration Payload.
 */

export interface NegotiationAssessment {
  recommendedMin: number;
  recommendedMax: number;
  quotedDifferencePct: number | null;
  overchargeWarning: boolean;
  summary: string;
}

export function computeNegotiationRange({
  estimatedLow,
  estimatedTotal,
  estimatedHigh,
  quotedFare = null,
}: {
  estimatedLow: number;
  estimatedTotal: number;
  estimatedHigh: number;
  quotedFare?: number | null;
}): NegotiationAssessment {
  const low = Math.max(0, Number(estimatedLow) || 0);
  const expected = Math.max(0, Number(estimatedTotal) || 0);
  const high = Math.max(low, Number(estimatedHigh) || expected);

  // Target negotiation range sits between low estimate and expected baseline (+5% buffer).
  const recommendedMin = Math.round(low * 100) / 100;
  const recommendedMax = Math.round(Math.min(high, expected * 1.05) * 100) / 100;

  const quoted = quotedFare !== null && quotedFare !== undefined ? Number(quotedFare) : NaN;
  if (!Number.isFinite(quoted) || quoted <= 0 || expected <= 0) {
    return {
      recommendedMin,
      recommendedMax,
      quotedDifferencePct: null,
      overchargeWarning: false,
      summary: `A fair negotiation range is typically ${recommendedMin}–${recommendedMax} based on the baseline tariff estimate.`,
    };
  }

  const diffPct = Math.round(((quoted - expected) / expected) * 1000) / 10;
  const overchargeWarning = quoted > high;

  let summary = `Quoted fare is ${diffPct > 0 ? '+' : ''}${diffPct}% versus expected estimate.`;
  if (overchargeWarning) {
    summary += ` This exceeds the upper reasonable bound (${high}). Consider negotiating toward ${recommendedMin}–${recommendedMax} or using an official prepaid counter.`;
  } else if (quoted > recommendedMax) {
    summary += ` Slightly above typical range — you may negotiate closer to ${recommendedMax}.`;
  } else {
    summary += ' Within the expected fair fare band.';
  }

  return {
    recommendedMin,
    recommendedMax,
    quotedDifferencePct: diffPct,
    overchargeWarning,
    summary,
  };
}

export interface CostCalculatorTransportPayload {
  transport_mode: string;
  provider: string;
  origin: string;
  destination: string;
  base_price: number;
  currency: string;
  source: 'fair_price_guide';
}

/**
 * Builds a clean handoff URL query string for Feature #7 True Cost Calculator
 * without modifying Feature #7 tables or creating duplicate records automatically.
 */
export function buildFeature7CalculatorLink(payload: CostCalculatorTransportPayload): string {
  const params = new URLSearchParams({
    from: 'fair-price',
    mode: payload.transport_mode,
    provider: payload.provider.slice(0, 80),
    origin: payload.origin.slice(0, 60),
    destination: payload.destination.slice(0, 60),
    amount: String(Math.round(payload.base_price * 100) / 100),
    currency: payload.currency.toUpperCase(),
  });
  return `/modules/true-cost-calculator/calculator?${params.toString()}`;
}
