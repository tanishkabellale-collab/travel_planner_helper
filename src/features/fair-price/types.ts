export type PriceCategory =
  | "taxi_cab"
  | "auto_rickshaw"
  | "public_transport"
  | "food_beverages"
  | "accommodation"
  | "tourist_attractions"
  | "local_shopping"
  | "guided_tours"
  | "other";

export type QuoteAssessmentKey =
  | "below_typical"
  | "fair_price"
  | "slightly_expensive"
  | "potentially_overpriced"
  | "significantly_overpriced"
  | "insufficient_data";

export interface PriceBenchmark {
  id: string;
  city: string;
  category: PriceCategory;
  itemName: string;
  unit: string;
  currency: string;
  minPrice: number;
  typicalPrice: number;
  maxPrice: number;
  isDemo: true;
  notes: string;
}

export interface ScamAlertItem {
  id: string;
  title: string;
  category: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  summary: string;
  redFlags: readonly string[];
  whatToDo: readonly string[];
}

export interface QuoteCheckResult {
  assessmentKey: QuoteAssessmentKey;
  label: string;
  quotedTotal: number;
  fairMin: number | null;
  typicalPrice: number | null;
  fairMax: number | null;
  differencePct: number | null;
  explanation: string;
}

export interface FareEstimateResult {
  baseFare: number;
  distanceCharge: number;
  waitingCharge: number;
  nightSurcharge: number;
  tolls: number;
  total: number;
}
