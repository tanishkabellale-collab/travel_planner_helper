export type TravelStyle = "budget" | "standard" | "premium" | "luxury";

export type ExpenseSection =
  | "transport"
  | "accommodation"
  | "food"
  | "activities"
  | "hidden"
  | "insurance"
  | "contingency"
  | "other";

export type ChargeType = "fixed" | "percentage";
export type BillingCycle = "one_time" | "per_day" | "per_night";
export type PricingScope = "per_person" | "group";

export interface TripCostConfig {
  tripName: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  adults: number;
  children: number;
  childCostFactor: number;
  travelStyle: TravelStyle;
  primaryCurrency: string;
  targetBudget: number;
}

export interface CostLineItem {
  id: string;
  title: string;
  section: ExpenseSection;
  unitAmount: number;
  quantity: number;
  chargeType: ChargeType;
  billingCycle: BillingCycle;
  pricingScope: PricingScope;
  notes?: string;
}

export interface SectionSummary {
  section: ExpenseSection;
  label: string;
  total: number;
  sharePct: number;
  itemCount: number;
}

export interface TripCostBreakdown {
  tripDays: number;
  nights: number;
  travellersTotal: number;
  effectiveTravellers: number;
  fixedSubtotal: number;
  percentageAddonsTotal: number;
  grandTotal: number;
  perPerson: number;
  perDay: number;
  targetBudget: number;
  varianceAmount: number;
  variancePct: number | null;
  status: "under" | "on_track" | "over" | "no_budget";
  bySection: readonly SectionSummary[];
  lineTotals: Record<string, number>;
}
