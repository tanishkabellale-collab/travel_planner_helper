export function calculateTripCosts(input: {
  trip?: Record<string, unknown>;
  transports?: readonly Record<string, unknown>[];
  accommodations?: readonly Record<string, unknown>[];
  expenses?: readonly Record<string, unknown>[];
  currencySettings?: Record<string, unknown>;
  rates?: Record<string, unknown>;
  manualRatesByPair?: Record<string, unknown>;
}): {
  ok: boolean;
  primaryCurrency: string;
  tripDays: number;
  nights: number;
  travellers: { adults: number; children: number; total: number };
  grandTotal: number;
  perPersonTotal: number;
  dailyAverage: number;
  targetBudget: number;
  remainingBudget: number | null;
  budgetUtilizationPct: number | null;
  subtotals: {
    transportation: number;
    localTransportation: number;
    accommodation: number;
    food: number;
    activities: number;
    shopping: number;
    insurance: number;
    other: number;
    hiddenFees: number;
    taxes: number;
    preContingencySubtotal: number;
    contingencyReserve: number;
  };
  warnings: string[];
  usesDemoRates: boolean;
};
