import { AlertTriangle, Calendar, PiggyBank, TrendingUp, Users, Wallet } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Card, CardContent } from '../../../components/ui/Card';
import { cn } from '../../../utils/cn';
import { formatCurrency } from '../currencies';

export function SummaryStatCards({ calculation, savedTripsCount = 0, showWarnings = true }) {
  const currency = calculation?.primaryCurrency || 'USD';
  const targetBudget = calculation?.targetBudget || 0;
  const utilization = calculation?.budgetUtilizationPct || 0;
  const remaining = calculation?.remainingBudget ?? 0;
  const isOverBudget = targetBudget > 0 && remaining < 0;

  const barColor =
    utilization > 100
      ? 'bg-rose-600'
      : utilization > 90
        ? 'bg-amber-500'
        : utilization > 75
          ? 'bg-sky-600'
          : 'bg-brand-600';

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-5 pb-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>Total Estimated Cost</span>
              <Wallet className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {formatCurrency(calculation.grandTotal, currency)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Incl. taxes & {formatCurrency(calculation.subtotals.contingencyReserve, currency)} reserve
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>Cost Per Traveller</span>
              <Users className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {formatCurrency(calculation.perPersonTotal, currency)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {calculation.travellers.adults} adult(s), {calculation.travellers.children} child(ren)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>Daily Average</span>
              <Calendar className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {formatCurrency(calculation.dailyAverage, currency)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Across {calculation.tripDays} days ({calculation.nights} nights)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5 pb-5">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>{targetBudget > 0 ? 'Budget Remaining' : 'Highest Category'}</span>
              {targetBudget > 0 ? (
                <PiggyBank className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              ) : (
                <TrendingUp className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              )}
            </div>
            {targetBudget > 0 ? (
              <>
                <p
                  className={cn(
                    'mt-2 text-2xl font-bold tracking-tight',
                    isOverBudget
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  )}
                >
                  {formatCurrency(remaining, currency)}
                </p>
                <div className="mt-2 space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={cn('h-full rounded-full transition-all', barColor)}
                      style={{ width: `${Math.min(100, Math.max(0, utilization))}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {utilization.toFixed(1)}% of {formatCurrency(targetBudget, currency)} budget
                  </p>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {calculation.highestCategory ? calculation.highestCategory.label : 'No items yet'}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {calculation.highestCategory
                    ? `${formatCurrency(calculation.highestCategory.amount, currency)} (${calculation.highestCategory.sharePct}%)`
                    : `${savedTripsCount} saved trip(s)`}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {showWarnings && calculation.warnings?.length > 0 && (
        <div className="space-y-2" aria-label="Rule-based budget alerts">
          {calculation.warnings.map((warn, idx) => (
            <Alert
              key={`${warn.code}-${idx}`}
              variant={warn.level === 'danger' ? 'error' : warn.level === 'warning' ? 'warning' : 'info'}
              title={warn.code.replace(/_/g, ' ')}
            >
              <div className="flex items-center gap-2">
                {warn.level !== 'info' && (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{warn.message}</span>
              </div>
            </Alert>
          ))}
        </div>
      )}
    </div>
  );
}
