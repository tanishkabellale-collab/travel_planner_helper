import type { ItineraryItem, PlannerBudgetSummary, TripRecord } from './planner';
import { sumItineraryEstimatedCost } from './planner';

export type SplitMode = 'equal' | 'custom';

export interface SplitParticipant {
  id: string;
  label: string;
  paidAmount?: number;
  customAmount?: number;
}

export interface SplitAllocation {
  id: string;
  label: string;
  paidAmount: number;
  owedAmount: number;
  netBalance: number; // positive = owed money, negative = owes money
}

export interface ExpenseSplitResult {
  ok: boolean;
  totalAmount: number;
  allocatedTotal: number;
  allocations: SplitAllocation[];
  error?: string;
}

/**
 * Splits a group expense accurately using integer cents so allocated amounts
 * always sum identically to `totalAmount` (distributing remainder pennies cleanly).
 */
export function calculateExpenseSplit(
  totalAmount: number,
  participants: SplitParticipant[],
  mode: SplitMode = 'equal'
): ExpenseSplitResult {
  const total = Number(totalAmount);
  if (!Number.isFinite(total) || total < 0) {
    return {
      ok: false,
      totalAmount: 0,
      allocatedTotal: 0,
      allocations: [],
      error: 'Expense total must be a non-negative number.',
    };
  }
  if (!Array.isArray(participants) || participants.length === 0) {
    return {
      ok: false,
      totalAmount: total,
      allocatedTotal: 0,
      allocations: [],
      error: 'Add at least one traveller to split this expense.',
    };
  }

  const totalCents = Math.round(total * 100);
  const allocations: SplitAllocation[] = [];

  if (mode === 'equal') {
    const baseShare = Math.floor(totalCents / participants.length);
    let remainder = totalCents - baseShare * participants.length;

    for (const p of participants) {
      const owedCents = baseShare + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;
      const paidCents = Math.round((Number(p.paidAmount) || 0) * 100);
      allocations.push({
        id: p.id,
        label: p.label,
        paidAmount: paidCents / 100,
        owedAmount: owedCents / 100,
        netBalance: (paidCents - owedCents) / 100,
      });
    }
  } else {
    let customSumCents = 0;
    for (const p of participants) {
      const share = Number(p.customAmount ?? 0);
      if (!Number.isFinite(share) || share < 0) {
        return {
          ok: false,
          totalAmount: total,
          allocatedTotal: 0,
          allocations: [],
          error: `Custom share for "${p.label}" must be a non-negative number.`,
        };
      }
      customSumCents += Math.round(share * 100);
    }

    if (customSumCents !== totalCents) {
      return {
        ok: false,
        totalAmount: totalCents / 100,
        allocatedTotal: customSumCents / 100,
        allocations: [],
        error: `Custom shares (${(customSumCents / 100).toFixed(2)}) must equal the total expense (${(totalCents / 100).toFixed(2)}).`,
      };
    }

    for (const p of participants) {
      const owedCents = Math.round((Number(p.customAmount) || 0) * 100);
      const paidCents = Math.round((Number(p.paidAmount) || 0) * 100);
      allocations.push({
        id: p.id,
        label: p.label,
        paidAmount: paidCents / 100,
        owedAmount: owedCents / 100,
        netBalance: (paidCents - owedCents) / 100,
      });
    }
  }

  const allocatedTotalCents = allocations.reduce((sum, a) => sum + Math.round(a.owedAmount * 100), 0);
  return {
    ok: true,
    totalAmount: totalCents / 100,
    allocatedTotal: allocatedTotalCents / 100,
    allocations,
  };
}

export interface BudgetForecast {
  currency: string;
  targetBudget: number;
  actualSpent: number;
  remainingPlannedCost: number;
  projectedFinalCost: number;
  projectedOverrun: number;
  perTravellerProjected: number;
  status: 'on_track' | 'tight' | 'overrun' | 'no_budget';
  isEstimate: true;
}

/**
 * Rule-based budget forecast combining confirmed actual spend with remaining
 * planned itinerary items. Always labelled as an estimate.
 */
export function computeBudgetForecast(
  trip: Pick<TripRecord, 'target_budget' | 'primary_currency' | 'travellers_total'>,
  budgetSummary: PlannerBudgetSummary,
  itineraryItems: ItineraryItem[] = []
): BudgetForecast {
  const currency = budgetSummary.currency || trip.primary_currency || 'INR';
  const targetBudget = Number(budgetSummary.targetBudget ?? trip.target_budget ?? 0);
  const actualSpent = Number(budgetSummary.confirmedTotal ?? 0);
  const remainingItems = itineraryItems.filter(
    (i) => i.status !== 'completed' && i.status !== 'skipped'
  );
  const remainingPlannedCost = budgetSummary.hasLinkedBundle
    ? Math.max(0, Number(budgetSummary.estimatedTotal) - actualSpent)
    : sumItineraryEstimatedCost(remainingItems);

  const projectedFinalCost = Number((actualSpent + remainingPlannedCost).toFixed(2));
  const projectedOverrun =
    targetBudget > 0 ? Number(Math.max(0, projectedFinalCost - targetBudget).toFixed(2)) : 0;
  const travellers = Math.max(1, Number(trip.travellers_total || 1));

  let status: BudgetForecast['status'] = 'no_budget';
  if (targetBudget > 0) {
    const pct = (projectedFinalCost / targetBudget) * 100;
    if (pct > 100) status = 'overrun';
    else if (pct > 85) status = 'tight';
    else status = 'on_track';
  }

  return {
    currency,
    targetBudget,
    actualSpent,
    remainingPlannedCost,
    projectedFinalCost,
    projectedOverrun,
    perTravellerProjected: Number((projectedFinalCost / travellers).toFixed(2)),
    status,
    isEstimate: true,
  };
}
