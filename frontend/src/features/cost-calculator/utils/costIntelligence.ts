/**
 * Feature #7 — Advanced Cost Scenarios & Explainable Recommendation Engine.
 * Strictly deterministic and transparent: every scenario and recommendation
 * exposes the exact rule/reason that generated it (no fake AI or fabricated quotes).
 */

export interface CategoryItem {
  key: string;
  label: string;
  amount: number;
  sharePct: number;
}

export interface CostScenario {
  id: 'low' | 'expected' | 'high';
  label: string;
  total: number;
  perPerson: number;
  dailyAverage: number;
  deltaFromExpected: number;
  deltaPct: number;
  assumptions: string;
}

export interface BudgetVariance {
  targetBudget: number;
  estimatedTotal: number;
  actualTotal: number | null;
  remainingEstimated: number;
  remainingActual: number | null;
  utilizationPct: number;
  alertLevel: 'none' | 'healthy' | 'caution' | 'warning' | 'over_budget';
  message: string;
}

export interface CostRecommendation {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  categoryKey?: string;
  potentialSavings: number;
  action: string;
  reason: string;
}

export interface CalculationSnapshot {
  primaryCurrency?: string;
  tripDays?: number;
  nights?: number;
  travellers?: { total?: number; adults?: number; children?: number };
  grandTotal?: number;
  perPersonTotal?: number;
  dailyAverage?: number;
  targetBudget?: number;
  remainingBudget?: number;
  budgetUtilizationPct?: number;
  actualTotal?: number | null;
  fxConversionFeeTotal?: number;
  usesDemoRates?: boolean;
  subtotals?: {
    contingencyReserve?: number;
    preContingencySubtotal?: number;
    taxes?: number;
    hiddenFees?: number;
  };
  categoryBreakdown?: CategoryItem[];
}

function round2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Generates transparent Low / Expected / High cost scenarios using category-aware
 * variance bands (fixed taxes/insurance vary less than discretionary food/activities/transport).
 */
export function computeCostScenarios(calculation: CalculationSnapshot): CostScenario[] {
  const expectedTotal = Math.max(0, Number(calculation.grandTotal) || 0);
  const days = Math.max(1, Number(calculation.tripDays) || 1);
  const travellers = Math.max(1, Number(calculation.travellers?.total) || 1);
  const categories = calculation.categoryBreakdown || [];

  if (expectedTotal === 0 || categories.length === 0) {
    return [
      {
        id: 'low',
        label: 'Low / Frugal',
        total: 0,
        perPerson: 0,
        dailyAverage: 0,
        deltaFromExpected: 0,
        deltaPct: 0,
        assumptions: 'Add expenses to compute scenario bands.',
      },
      {
        id: 'expected',
        label: 'Expected (Baseline)',
        total: 0,
        perPerson: 0,
        dailyAverage: 0,
        deltaFromExpected: 0,
        deltaPct: 0,
        assumptions: 'Exact sum of entered trip estimates plus contingency.',
      },
      {
        id: 'high',
        label: 'High / Buffer',
        total: 0,
        perPerson: 0,
        dailyAverage: 0,
        deltaFromExpected: 0,
        deltaPct: 0,
        assumptions: 'Add expenses to compute scenario bands.',
      },
    ];
  }

  // Category-specific illustrative variance factors (low / high).
  const BANDS: Record<string, [number, number]> = {
    transportation: [0.9, 1.18],
    localTransportation: [0.85, 1.25],
    accommodation: [0.88, 1.2],
    food: [0.8, 1.25],
    activities: [0.75, 1.3],
    shopping: [0.5, 1.4],
    insurance: [1.0, 1.0],
    taxes: [1.0, 1.05],
    hiddenFees: [0.9, 1.25],
    other: [0.85, 1.25],
    contingency: [0.5, 1.3],
  };

  let lowTotal = 0;
  let highTotal = 0;
  for (const cat of categories) {
    const amt = Math.max(0, Number(cat.amount) || 0);
    const [lowMult, highMult] = BANDS[cat.key] || [0.9, 1.15];
    lowTotal += amt * lowMult;
    highTotal += amt * highMult;
  }

  const makeScenario = (
    id: 'low' | 'expected' | 'high',
    label: string,
    rawTotal: number,
    assumptions: string
  ): CostScenario => {
    const total = round2(rawTotal);
    const deltaFromExpected = round2(total - expectedTotal);
    const deltaPct = expectedTotal > 0 ? round2((deltaFromExpected / expectedTotal) * 100) : 0;
    return {
      id,
      label,
      total,
      perPerson: round2(total / travellers),
      dailyAverage: round2(total / days),
      deltaFromExpected,
      deltaPct,
      assumptions,
    };
  };

  return [
    makeScenario(
      'low',
      'Low / Frugal',
      lowTotal,
      'Assumes off-peak stays, public transit, reduced discretionary shopping/activities, and lower contingency draw.'
    ),
    makeScenario(
      'expected',
      'Expected (Baseline)',
      expectedTotal,
      'Exact total of your entered estimates, taxes, fees, and contingency reserve.'
    ),
    makeScenario(
      'high',
      'High / Surge Buffer',
      highTotal,
      'Accounts for peak-demand transport/lodging (+18–20%), higher daily food/activity spend (+25–30%), and contingency buffer.'
    ),
  ];
}

export function computeBudgetVariance(calculation: CalculationSnapshot): BudgetVariance {
  const targetBudget = Math.max(0, Number(calculation.targetBudget) || 0);
  const estimatedTotal = Math.max(0, Number(calculation.grandTotal) || 0);
  const actualRaw = calculation.actualTotal;
  const actualTotal =
    actualRaw !== null && actualRaw !== undefined && Number.isFinite(Number(actualRaw))
      ? Math.max(0, Number(actualRaw))
      : null;

  const remainingEstimated = round2(targetBudget - estimatedTotal);
  const remainingActual = actualTotal !== null ? round2(targetBudget - actualTotal) : null;
  const utilizationPct = targetBudget > 0 ? round2((estimatedTotal / targetBudget) * 100) : 0;

  if (targetBudget === 0) {
    return {
      targetBudget: 0,
      estimatedTotal: round2(estimatedTotal),
      actualTotal,
      remainingEstimated: 0,
      remainingActual: null,
      utilizationPct: 0,
      alertLevel: 'none',
      message: 'Set a target budget in Trip Config to enable overspending alerts and remaining-budget tracking.',
    };
  }

  if (utilizationPct > 100) {
    return {
      targetBudget,
      estimatedTotal: round2(estimatedTotal),
      actualTotal,
      remainingEstimated,
      remainingActual,
      utilizationPct,
      alertLevel: 'over_budget',
      message: `Estimated total exceeds your target budget by ${round2(estimatedTotal - targetBudget)} (${utilizationPct}% utilized).`,
    };
  }

  if (utilizationPct >= 90) {
    return {
      targetBudget,
      estimatedTotal: round2(estimatedTotal),
      actualTotal,
      remainingEstimated,
      remainingActual,
      utilizationPct,
      alertLevel: 'warning',
      message: `Budget utilization is at ${utilizationPct}%. Very little buffer remains before overspending.`,
    };
  }

  if (utilizationPct >= 75) {
    return {
      targetBudget,
      estimatedTotal: round2(estimatedTotal),
      actualTotal,
      remainingEstimated,
      remainingActual,
      utilizationPct,
      alertLevel: 'caution',
      message: `You have allocated ${utilizationPct}% of your target budget.`,
    };
  }

  return {
    targetBudget,
    estimatedTotal: round2(estimatedTotal),
    actualTotal,
    remainingEstimated,
    remainingActual,
    utilizationPct,
    alertLevel: 'healthy',
    message: `Comfortably within budget at ${utilizationPct}% utilization.`,
  };
}

/**
 * Deterministic, explainable recommendation engine.
 * Every suggestion states *why* it fired and estimated savings math.
 */
export function generateCostRecommendations(
  calculation: CalculationSnapshot,
  {
    hasFuelOrTransport = false,
    hasHiddenFeeItems = false,
  }: { hasFuelOrTransport?: boolean; hasHiddenFeeItems?: boolean } = {}
): CostRecommendation[] {
  const recs: CostRecommendation[] = [];
  const total = Math.max(0, Number(calculation.grandTotal) || 0);
  const targetBudget = Math.max(0, Number(calculation.targetBudget) || 0);
  const days = Math.max(1, Number(calculation.tripDays) || 1);
  const travellers = Math.max(1, Number(calculation.travellers?.total) || 1);
  const categories = (calculation.categoryBreakdown || []).filter((c) => c.amount > 0);
  const reserve = Math.max(0, Number(calculation.subtotals?.contingencyReserve) || 0);

  if (total === 0) {
    recs.push({
      id: 'empty-estimate',
      severity: 'info',
      title: 'Add your core travel expenses to unlock insights',
      potentialSavings: 0,
      action: 'Enter at least transportation, accommodation, and daily food estimates in Calculator & Expenses.',
      reason: 'Total estimated trip cost is currently 0, so category concentration and savings checks cannot run yet.',
    });
    return recs;
  }

  // 1. Unrealistic / over-budget warning
  if (targetBudget > 0 && total > targetBudget) {
    const gap = round2(total - targetBudget);
    recs.push({
      id: 'over-budget',
      severity: 'critical',
      title: 'Estimated cost exceeds target budget',
      potentialSavings: gap,
      action: `Reduce discretionary categories or raise your target budget by at least ${gap}.`,
      reason: `Calculated grand total (${round2(total)}) is ${round2((gap / targetBudget) * 100)}% above your target budget (${round2(targetBudget)}).`,
    });
  } else if (targetBudget > 0 && total / (days * travellers) < 10) {
    recs.push({
      id: 'low-daily-budget',
      severity: 'warning',
      title: 'Very low per-person daily cost detected',
      potentialSavings: 0,
      action: 'Double-check whether accommodation, meals, or local transit entries are missing.',
      reason: `Average daily cost per traveller is only ${round2(total / (days * travellers))} across ${days} day(s) and ${travellers} traveller(s), which may underestimate real trip costs.`,
    });
  }

  // 2. Dominant category concentration (> 45% of trip)
  for (const cat of categories) {
    if (cat.sharePct >= 45 && cat.key !== 'contingency') {
      const estSaving = round2(cat.amount * 0.12);
      recs.push({
        id: `dominant-${cat.key}`,
        severity: 'warning',
        title: `${cat.label} accounts for ${cat.sharePct}% of your budget`,
        categoryKey: cat.key,
        potentialSavings: estSaving,
        action: `Compare alternative ${cat.label.toLowerCase()} options — even a 12% reduction saves ~${estSaving}.`,
        reason: `Rule triggered because ${cat.label} exceeds the 45% single-category concentration threshold.`,
      });
    }
  }

  // 3. Unusual discretionary spending (shopping or activities > 25%)
  const discretionary = categories.find((c) => c.key === 'shopping' && c.sharePct >= 20);
  if (discretionary) {
    const estSaving = round2(discretionary.amount * 0.2);
    recs.push({
      id: 'high-shopping',
      severity: 'info',
      title: 'Shopping share is above typical planning range',
      categoryKey: 'shopping',
      potentialSavings: estSaving,
      action: `Consider capping shopping at 80% of the current estimate to free up ~${estSaving} for essentials or reserve.`,
      reason: `Shopping currently represents ${discretionary.sharePct}% of total estimated spend (above the 20% advisory threshold).`,
    });
  }

  // 4. Hidden costs reminder
  if (!hasHiddenFeeItems && (calculation.fxConversionFeeTotal || 0) === 0) {
    recs.push({
      id: 'missing-hidden-fees',
      severity: 'info',
      title: 'No hidden fees or FX charges included',
      potentialSavings: 0,
      action: 'Use the Hidden Costs Analyzer templates to add baggage, tourist tax, card FX, or booking platform fees.',
      reason: 'Hidden charges and card conversion spreads commonly add 3–8% to real trip costs when omitted from estimates.',
    });
  }

  // 5. Emergency contingency reserve check
  const preContingency = Math.max(0, Number(calculation.subtotals?.preContingencySubtotal) || total - reserve);
  const reservePct = preContingency > 0 ? round2((reserve / preContingency) * 100) : 0;
  if (reservePct < 5) {
    const recommendedReserve = round2(preContingency * 0.1);
    recs.push({
      id: 'low-reserve',
      severity: 'warning',
      title: 'Emergency contingency reserve is below 5%',
      categoryKey: 'contingency',
      potentialSavings: 0,
      action: `Increase Contingency Buffer to 8–10% (~${recommendedReserve}) for unexpected delays or medical costs.`,
      reason: `Current reserve ratio is ${reservePct}% of pre-contingency costs, which leaves minimal cushion for price spikes or rebooking.`,
    });
  }

  // 6. Fuel / local transport check
  if (!hasFuelOrTransport) {
    recs.push({
      id: 'check-transport',
      severity: 'info',
      title: 'Verify local transit and fuel expenses',
      categoryKey: 'localTransportation',
      potentialSavings: 0,
      action: 'Add airport transfers, taxis, public transport, or road-trip fuel estimates if applicable.',
      reason: 'No transportation line items were detected in your current calculation.',
    });
  }

  // 7. Demo exchange-rate notice
  if (calculation.usesDemoRates) {
    recs.push({
      id: 'demo-fx-notice',
      severity: 'info',
      title: 'Illustrative exchange rates are active',
      potentialSavings: 0,
      action: 'Verify FX pairs with your bank/card provider or enter a manual rate override before booking.',
      reason: 'One or more multi-currency conversions currently rely on seeded demonstration rates rather than live FX quotes.',
    });
  }

  return recs;
}
