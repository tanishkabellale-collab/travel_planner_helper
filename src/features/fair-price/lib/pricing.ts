import type {
  FareEstimateResult,
  PriceBenchmark,
  PriceCategory,
  QuoteAssessmentKey,
  QuoteCheckResult,
  ScamAlertItem,
} from "../types";

export const PRICE_CATEGORIES: readonly {
  id: PriceCategory;
  label: string;
  tolerancePct: number;
}[] = [
  { id: "taxi_cab", label: "Taxi & Cab", tolerancePct: 12 },
  { id: "auto_rickshaw", label: "Auto-Rickshaw", tolerancePct: 15 },
  { id: "public_transport", label: "Public Transport", tolerancePct: 5 },
  { id: "food_beverages", label: "Food & Beverages", tolerancePct: 15 },
  { id: "accommodation", label: "Accommodation", tolerancePct: 20 },
  { id: "tourist_attractions", label: "Tourist Attractions", tolerancePct: 8 },
  { id: "local_shopping", label: "Local Shopping", tolerancePct: 20 },
  { id: "guided_tours", label: "Guided Tours", tolerancePct: 18 },
  { id: "other", label: "Other Services", tolerancePct: 15 },
];

export const CATEGORY_TOLERANCE: Record<PriceCategory, number> = Object.fromEntries(
  PRICE_CATEGORIES.map((c) => [c.id, c.tolerancePct]),
) as Record<PriceCategory, number>;

export const CATEGORY_LABELS: Record<PriceCategory, string> = Object.fromEntries(
  PRICE_CATEGORIES.map((c) => [c.id, c.label]),
) as Record<PriceCategory, string>;

/**
 * Clearly labelled DEMO benchmarks ported from completed-features.
 * Never presented as live verified government tariffs or market prices.
 */
export const DEMO_BENCHMARKS: readonly PriceBenchmark[] = [
  {
    id: "demo-b-1",
    city: "Mumbai",
    category: "taxi_cab",
    itemName: "Metered city taxi (5 km daytime)",
    unit: "per ride",
    currency: "INR",
    minPrice: 110,
    typicalPrice: 145,
    maxPrice: 190,
    isDemo: true,
    notes: "DEMO DATA: Illustrative daytime metered cab range. Always verify current RTO tariff card.",
  },
  {
    id: "demo-b-2",
    city: "Mumbai",
    category: "auto_rickshaw",
    itemName: "Metered auto-rickshaw (3 km suburban)",
    unit: "per ride",
    currency: "INR",
    minPrice: 40,
    typicalPrice: 58,
    maxPrice: 80,
    isDemo: true,
    notes: "DEMO DATA: Illustrative suburban auto fare. Ask for meter or check official fare chart.",
  },
  {
    id: "demo-b-3",
    city: "Mumbai",
    category: "public_transport",
    itemName: "Local metro single journey",
    unit: "per ticket",
    currency: "INR",
    minPrice: 10,
    typicalPrice: 30,
    maxPrice: 60,
    isDemo: true,
    notes: "DEMO DATA: Distance-based metro ticket band.",
  },
  {
    id: "demo-b-4",
    city: "Mumbai",
    category: "food_beverages",
    itemName: "Casual South Indian / thali meal",
    unit: "per meal",
    currency: "INR",
    minPrice: 120,
    typicalPrice: 220,
    maxPrice: 380,
    isDemo: true,
    notes: "DEMO DATA: Non-AC to casual AC eatery meal.",
  },
  {
    id: "demo-b-5",
    city: "Goa",
    category: "taxi_cab",
    itemName: "Airport to North Goa cab",
    unit: "per ride",
    currency: "INR",
    minPrice: 1100,
    typicalPrice: 1500,
    maxPrice: 2100,
    isDemo: true,
    notes: "DEMO DATA: Illustrative prepaid counter reference range.",
  },
  {
    id: "demo-b-6",
    city: "Jaipur",
    category: "tourist_attractions",
    itemName: "Heritage fort entry ticket (standard)",
    unit: "per person",
    currency: "INR",
    minPrice: 100,
    typicalPrice: 250,
    maxPrice: 550,
    isDemo: true,
    notes: "DEMO DATA: Check official monument ticket counters for Indian vs foreign national slabs.",
  },
  {
    id: "demo-b-7",
    city: "Jaipur",
    category: "guided_tours",
    itemName: "Half-day city heritage walking tour",
    unit: "per group",
    currency: "INR",
    minPrice: 1200,
    typicalPrice: 1800,
    maxPrice: 2800,
    isDemo: true,
    notes: "DEMO DATA: Illustrative certified guide rate.",
  },
];

export const SCAM_ALERTS: readonly ScamAlertItem[] = [
  {
    id: "scam-broken-meter",
    title: "Broken meter / flat-rate airport cab overcharging",
    category: "Taxi & Auto",
    riskLevel: "high",
    summary:
      "Drivers claim the meter is broken or that an official route is closed to push an inflated flat fare.",
    redFlags: [
      "Refusal to start the meter or quote a fixed price before pickup",
      "Claiming your hotel is 'closed' or 'unsafe' and suggesting an alternative",
      "No official prepaid counter receipt at airports or major railway stations",
    ],
    whatToDo: [
      "Use official prepaid taxi/auto booths inside the terminal or regulated ride-hailing apps",
      "Confirm the fare before getting in and keep the receipt or screenshot",
      "Call 112 if you feel threatened or 1363 for tourist assistance",
    ],
  },
  {
    id: "scam-fake-tickets",
    title: "Unofficial touts selling fake or inflated monument tickets",
    category: "Tickets & Guides",
    riskLevel: "high",
    summary:
      "Unauthorized sellers near heritage gates sell photocopied passes or charge above the printed counter rate.",
    redFlags: [
      "Approaching you before the official entrance queue",
      "Handwritten passes or missing QR / government ASI header",
      "Claiming the main counter is sold out",
    ],
    whatToDo: [
      "Buy tickets only inside the official ASI / state monument booth or official portal",
      "Ask to see official guide ID badges before hiring a guide",
    ],
  },
  {
    id: "scam-dcc",
    title: "Dynamic Currency Conversion (DCC) on card terminals",
    category: "Payments & Forex",
    riskLevel: "medium",
    summary:
      "Merchants or ATMs ask to charge your card in your home currency using an unfavourable exchange rate plus extra bank markup.",
    redFlags: [
      "Terminal screen prompts 'Pay in INR' vs local currency abroad (or home currency in India)",
      "No clear disclosure of the conversion spread before tapping",
    ],
    whatToDo: [
      "Always choose the local currency of the country you are paying in",
      "Verify your bank's DCC markup in Safar Go's Currency & Payment Helper (#12)",
    ],
  },
  {
    id: "scam-fake-listings",
    title: "Off-platform accommodation deposit requests",
    category: "Accommodation",
    riskLevel: "critical",
    summary:
      "Fraudulent listings ask travellers to send direct bank transfers or UPI payments outside the booking platform.",
    redFlags: [
      "Urgent pressure to pay via direct UPI/wire for a 'discount'",
      "Refusal to keep chat inside the verified booking platform",
      "Address does not match map pin or satellite view",
    ],
    whatToDo: [
      "Keep all payments and messages inside verified booking platforms",
      "For UPI or cyber fraud in India, immediately call 1930 (National Cybercrime Helpline)",
    ],
  },
];

const ASSESSMENT_LABELS: Record<QuoteAssessmentKey, { label: string; description: string }> = {
  below_typical: {
    label: "Below typical range",
    description: "Lower than the reference band. Double-check inclusions, safety, and legitimacy.",
  },
  fair_price: {
    label: "Fair price",
    description: "Within the expected demo reference range for this category.",
  },
  slightly_expensive: {
    label: "Slightly expensive",
    description: "Moderately above the reference ceiling. May reflect peak hours or comfort tier.",
  },
  potentially_overpriced: {
    label: "Potentially overpriced",
    description: "Noticeably above the reference ceiling. Confirm rates or check an alternative.",
  },
  significantly_overpriced: {
    label: "Significantly overpriced",
    description: "Well above the demo reference benchmark. Verify carefully before paying.",
  },
  insufficient_data: {
    label: "No matching benchmark",
    description: "No benchmark matches this selection. Treat the quote as unverified.",
  },
};

export function evaluatePriceQuote(
  benchmark: PriceBenchmark | null,
  unitQuoted: number,
  quantity: number,
  extraFees = 0,
): QuoteCheckResult {
  const qty = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  const quoted = Number.isFinite(unitQuoted) && unitQuoted >= 0 ? unitQuoted : 0;
  const extra = Number.isFinite(extraFees) && extraFees >= 0 ? extraFees : 0;
  const quotedTotal = Math.round((quoted * qty + extra) * 100) / 100;

  if (!benchmark) {
    return {
      assessmentKey: "insufficient_data",
      label: ASSESSMENT_LABELS.insufficient_data.label,
      quotedTotal,
      fairMin: null,
      typicalPrice: null,
      fairMax: null,
      differencePct: null,
      explanation: ASSESSMENT_LABELS.insufficient_data.description,
    };
  }

  const fairMin = Math.round(benchmark.minPrice * qty * 100) / 100;
  const typicalPrice = Math.round(benchmark.typicalPrice * qty * 100) / 100;
  const fairMax = Math.round(benchmark.maxPrice * qty * 100) / 100;
  const tolPct = CATEGORY_TOLERANCE[benchmark.category] ?? 15;

  const slightlyHighCeiling = fairMax * (1 + tolPct / 100);
  const overpricedCeiling = fairMax * (1 + (tolPct * 2.5) / 100);

  let assessmentKey: QuoteAssessmentKey;
  if (quotedTotal < fairMin) assessmentKey = "below_typical";
  else if (quotedTotal <= fairMax) assessmentKey = "fair_price";
  else if (quotedTotal <= slightlyHighCeiling) assessmentKey = "slightly_expensive";
  else if (quotedTotal <= overpricedCeiling) assessmentKey = "potentially_overpriced";
  else assessmentKey = "significantly_overpriced";

  const differencePct =
    typicalPrice > 0 ? Math.round(((quotedTotal - typicalPrice) / typicalPrice) * 1000) / 10 : 0;
  const pctLabel = `${differencePct > 0 ? "+" : ""}${differencePct.toFixed(1)}%`;

  return {
    assessmentKey,
    label: ASSESSMENT_LABELS[assessmentKey].label,
    quotedTotal,
    fairMin,
    typicalPrice,
    fairMax,
    differencePct,
    explanation: `${ASSESSMENT_LABELS[assessmentKey].description} Your quote is ${pctLabel} vs the typical demo reference (${typicalPrice} ${benchmark.currency}) using a ${tolPct}% category tolerance.`,
  };
}

export function estimateMeteredFare(params: {
  baseFare: number;
  baseKm: number;
  perKmRate: number;
  distanceKm: number;
  waitingMinutes?: number;
  waitingRatePerMin?: number;
  nightSurchargePct?: number;
  isNight?: boolean;
  tolls?: number;
}): FareEstimateResult {
  const baseFare = Math.max(0, Number.isFinite(params.baseFare) ? params.baseFare : 0);
  const baseKm = Math.max(0, Number.isFinite(params.baseKm) ? params.baseKm : 0);
  const perKmRate = Math.max(0, Number.isFinite(params.perKmRate) ? params.perKmRate : 0);
  const distanceKm = Math.max(0, Number.isFinite(params.distanceKm) ? params.distanceKm : 0);
  const waitingMinutes = Math.max(
    0,
    Number.isFinite(params.waitingMinutes ?? 0) ? (params.waitingMinutes ?? 0) : 0,
  );
  const waitingRate = Math.max(
    0,
    Number.isFinite(params.waitingRatePerMin ?? 0) ? (params.waitingRatePerMin ?? 0) : 0,
  );
  const tolls = Math.max(0, Number.isFinite(params.tolls ?? 0) ? (params.tolls ?? 0) : 0);
  const nightPct = Math.max(
    0,
    Number.isFinite(params.nightSurchargePct ?? 0) ? (params.nightSurchargePct ?? 0) : 0,
  );

  const billableExtraKm = Math.max(0, distanceKm - baseKm);
  const distanceCharge = Math.round(billableExtraKm * perKmRate * 100) / 100;
  const waitingCharge = Math.round(waitingMinutes * waitingRate * 100) / 100;
  const subtotal = baseFare + distanceCharge + waitingCharge;
  const nightSurcharge = params.isNight ? Math.round(subtotal * (nightPct / 100) * 100) / 100 : 0;
  const total = Math.round((subtotal + nightSurcharge + tolls) * 100) / 100;

  return { baseFare, distanceCharge, waitingCharge, nightSurcharge, tolls, total };
}
