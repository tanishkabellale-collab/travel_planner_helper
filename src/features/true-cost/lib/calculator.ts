import type {
  CostLineItem,
  ExpenseSection,
  SectionSummary,
  TripCostBreakdown,
  TripCostConfig,
} from "../types";

export const SECTION_META: readonly { id: ExpenseSection; label: string; hint: string }[] = [
  { id: "transport", label: "Transport", hint: "Flights, trains, buses, airport transfers" },
  { id: "accommodation", label: "Accommodation", hint: "Hotels, homestays, hostels" },
  { id: "food", label: "Food & Daily", hint: "Meals, water, snacks, coffee" },
  { id: "activities", label: "Activities & Permits", hint: "Tickets, guides, local tours" },
  { id: "hidden", label: "Hidden Costs", hint: "FX fees, OTA charges, tourist taxes, baggage" },
  { id: "insurance", label: "Insurance", hint: "Medical & trip protection policy" },
  { id: "contingency", label: "Contingency Buffer", hint: "Unexpected disruptions / emergencies" },
  { id: "other", label: "Other", hint: "SIM/eSIM, laundry, tips, shopping" },
];

export const SECTION_LABELS: Record<ExpenseSection, string> = Object.fromEntries(
  SECTION_META.map((s) => [s.id, s.label]),
) as Record<ExpenseSection, string>;

export const HIDDEN_COST_TEMPLATES: readonly Omit<CostLineItem, "id">[] = [
  {
    title: "Card FX markup (illustrative 3.5%)",
    section: "hidden",
    unitAmount: 3.5,
    quantity: 1,
    chargeType: "percentage",
    billingCycle: "one_time",
    pricingScope: "group",
    notes: "Illustrative percentage — adjust to match your actual bank schedule.",
  },
  {
    title: "Booking platform convenience fee (illustrative 2.5%)",
    section: "hidden",
    unitAmount: 2.5,
    quantity: 1,
    chargeType: "percentage",
    billingCycle: "one_time",
    pricingScope: "group",
    notes: "Illustrative OTA fee percentage — edit to match checkout total.",
  },
  {
    title: "Checked baggage / seat add-on (illustrative)",
    section: "hidden",
    unitAmount: 1500,
    quantity: 1,
    chargeType: "fixed",
    billingCycle: "one_time",
    pricingScope: "per_person",
    notes: "Illustrative add-on — verify airline fee schedule.",
  },
  {
    title: "Emergency contingency buffer (10%)",
    section: "contingency",
    unitAmount: 10,
    quantity: 1,
    chargeType: "percentage",
    billingCycle: "one_time",
    pricingScope: "group",
    notes: "Recommended reserve for delays, rebooking, or urgent care.",
  },
];

export const DEFAULT_TRIP_CONFIG: TripCostConfig = {
  tripName: "Sample India Trip",
  destination: "Pune & Sahyadri",
  departureDate: "2027-01-10",
  returnDate: "2027-01-13",
  adults: 2,
  children: 0,
  childCostFactor: 0.5,
  travelStyle: "standard",
  primaryCurrency: "INR",
  targetBudget: 30000,
};

export const INITIAL_DEMO_ITEMS: readonly CostLineItem[] = [
  {
    id: "demo-train",
    title: "Intercity train / bus (illustrative)",
    section: "transport",
    unitAmount: 1200,
    quantity: 2,
    chargeType: "fixed",
    billingCycle: "one_time",
    pricingScope: "per_person",
    notes: "Demo estimate — enter your actual fare.",
  },
  {
    id: "demo-stay",
    title: "Mid-range room (illustrative)",
    section: "accommodation",
    unitAmount: 3500,
    quantity: 1,
    chargeType: "fixed",
    billingCycle: "per_night",
    pricingScope: "group",
    notes: "Demo estimate — enter your quoted nightly total including taxes.",
  },
  {
    id: "demo-food",
    title: "Meals & water (illustrative)",
    section: "food",
    unitAmount: 700,
    quantity: 1,
    chargeType: "fixed",
    billingCycle: "per_day",
    pricingScope: "per_person",
    notes: "Demo estimate — adjust for your dining style.",
  },
  {
    id: "demo-local",
    title: "Local autos / cabs (illustrative)",
    section: "transport",
    unitAmount: 600,
    quantity: 1,
    chargeType: "fixed",
    billingCycle: "per_day",
    pricingScope: "group",
    notes: "Demo estimate — check metered rates on site.",
  },
  {
    id: "demo-contingency",
    title: "Contingency reserve (10%)",
    section: "contingency",
    unitAmount: 10,
    quantity: 1,
    chargeType: "percentage",
    billingCycle: "one_time",
    pricingScope: "group",
    notes: "Reserve for unexpected disruptions.",
  },
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseUtcMidnight(iso: string): number | null {
  const s = iso.trim();
  if (!ISO_DATE_RE.test(s)) return null;
  const parts = s.split("-").map(Number);
  const year = parts[0] ?? 0;
  const month = parts[1] ?? 0;
  const day = parts[2] ?? 0;
  const ts = Date.UTC(year, month - 1, day);
  const check = new Date(ts);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ts;
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function calculateTripDuration(
  departureDate: string,
  returnDate: string,
): { days: number; nights: number; validDates: boolean } {
  const start = parseUtcMidnight(departureDate);
  const end = parseUtcMidnight(returnDate);
  if (start === null || end === null || end < start) {
    return { days: 1, nights: 0, validDates: false };
  }
  const nights = Math.round((end - start) / 86_400_000);
  return { days: nights + 1, nights, validDates: true };
}

export function computeTripCostBreakdown(
  config: TripCostConfig,
  items: readonly CostLineItem[],
): TripCostBreakdown {
  const { days, nights } = calculateTripDuration(config.departureDate, config.returnDate);
  const adults = Number.isFinite(config.adults) && config.adults >= 1 ? Math.floor(config.adults) : 1;
  const children =
    Number.isFinite(config.children) && config.children >= 0 ? Math.floor(config.children) : 0;
  const childFactor =
    Number.isFinite(config.childCostFactor) &&
    config.childCostFactor >= 0 &&
    config.childCostFactor <= 1
      ? config.childCostFactor
      : 1;
  const travellersTotal = adults + children;
  const effectiveTravellers = Math.max(1, adults + children * childFactor);

  const lineTotals: Record<string, number> = {};
  const sectionTotals = new Map<ExpenseSection, { total: number; count: number }>();
  for (const s of SECTION_META) {
    sectionTotals.set(s.id, { total: 0, count: 0 });
  }

  let fixedSubtotal = 0;
  const fixedItems = items.filter((item) => item.chargeType === "fixed");
  const pctItems = items.filter((item) => item.chargeType === "percentage");

  for (const item of fixedItems) {
    const unit = Number.isFinite(item.unitAmount) && item.unitAmount >= 0 ? item.unitAmount : 0;
    const qty = Number.isFinite(item.quantity) && item.quantity >= 0 ? item.quantity : 0;
    const cycleMult =
      item.billingCycle === "per_day"
        ? days
        : item.billingCycle === "per_night"
          ? Math.max(0, nights)
          : 1;
    const scopeMult = item.pricingScope === "per_person" ? effectiveTravellers : 1;
    const total = roundMoney(unit * qty * cycleMult * scopeMult);
    lineTotals[item.id] = total;
    fixedSubtotal = roundMoney(fixedSubtotal + total);
    const bucket = sectionTotals.get(item.section);
    if (bucket) {
      bucket.total = roundMoney(bucket.total + total);
      bucket.count += 1;
    }
  }

  let percentageAddonsTotal = 0;
  for (const item of pctItems) {
    const pct = Number.isFinite(item.unitAmount) && item.unitAmount >= 0 ? item.unitAmount : 0;
    const qty = Number.isFinite(item.quantity) && item.quantity >= 0 ? item.quantity : 1;
    const total = roundMoney(fixedSubtotal * ((pct * qty) / 100));
    lineTotals[item.id] = total;
    percentageAddonsTotal = roundMoney(percentageAddonsTotal + total);
    const bucket = sectionTotals.get(item.section);
    if (bucket) {
      bucket.total = roundMoney(bucket.total + total);
      bucket.count += 1;
    }
  }

  const grandTotal = roundMoney(fixedSubtotal + percentageAddonsTotal);
  const perPerson = roundMoney(grandTotal / travellersTotal);
  const perDay = roundMoney(grandTotal / days);
  const targetBudget =
    Number.isFinite(config.targetBudget) && config.targetBudget > 0
      ? roundMoney(config.targetBudget)
      : 0;
  const varianceAmount = targetBudget > 0 ? roundMoney(grandTotal - targetBudget) : 0;
  const variancePct =
    targetBudget > 0 ? roundMoney(((grandTotal - targetBudget) / targetBudget) * 100) : null;

  let status: TripCostBreakdown["status"] = "no_budget";
  if (targetBudget > 0) {
    if (varianceAmount <= -0.01) status = "under";
    else if (varianceAmount <= targetBudget * 0.05) status = "on_track";
    else status = "over";
  }

  const bySection: SectionSummary[] = SECTION_META.map((s) => {
    const entry = sectionTotals.get(s.id) ?? { total: 0, count: 0 };
    return {
      section: s.id,
      label: s.label,
      total: entry.total,
      sharePct: grandTotal > 0 ? roundMoney((entry.total / grandTotal) * 100) : 0,
      itemCount: entry.count,
    };
  }).filter((s) => s.itemCount > 0 || s.total > 0);

  return {
    tripDays: days,
    nights,
    travellersTotal,
    effectiveTravellers: roundMoney(effectiveTravellers),
    fixedSubtotal,
    percentageAddonsTotal,
    grandTotal,
    perPerson,
    perDay,
    targetBudget,
    varianceAmount,
    variancePct,
    status,
    bySection,
    lineTotals,
  };
}

export function buildCostCsv(
  config: TripCostConfig,
  items: readonly CostLineItem[],
  breakdown: TripCostBreakdown,
): string {
  const csvCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const rows: string[] = [
    ["Trip", "Section", "Item", "Charge Type", "Cycle", "Scope", "Unit", "Qty", `Total (${config.primaryCurrency})`].map(csvCell).join(","),
  ];
  for (const item of items) {
    rows.push(
      [
        config.tripName,
        SECTION_LABELS[item.section],
        item.title,
        item.chargeType,
        item.billingCycle,
        item.pricingScope,
        item.unitAmount,
        item.quantity,
        breakdown.lineTotals[item.id] ?? 0,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  rows.push(["TOTAL", "", "", "", "", "", "", "", breakdown.grandTotal].map(csvCell).join(","));
  return rows.join("\n");
}
