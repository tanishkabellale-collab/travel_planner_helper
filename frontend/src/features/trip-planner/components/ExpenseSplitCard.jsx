import { useMemo, useState } from 'react';
import { Split, TrendingUp } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { formatCurrency } from '../../cost-calculator/currencies';
import { calculateExpenseSplit, computeBudgetForecast } from '../utils/financeTools';

export function ExpenseSplitCard({
  trip,
  budgetSummary,
  itineraryItems = [],
  travellers = [],
}) {
  const [splitMode, setSplitMode] = useState('equal');
  const [totalToSplit, setTotalToSplit] = useState(() => String(budgetSummary.estimatedTotal || 0));
  const [paidByIndex, setPaidByIndex] = useState(0);
  const [customShares, setCustomShares] = useState({});

  const forecast = useMemo(
    () => computeBudgetForecast(trip, budgetSummary, itineraryItems),
    [trip, budgetSummary, itineraryItems]
  );

  const participantList = useMemo(() => {
    const source =
      travellers.length > 0
        ? travellers.map((t) => ({ id: t.id, label: t.label }))
        : Array.from({ length: Math.max(1, Number(trip.travellers_total || 1)) }, (_, i) => ({
            id: `pax-${i + 1}`,
            label: `Traveller ${i + 1}`,
          }));

    const amount = Number(totalToSplit) || 0;
    return source.map((p, idx) => ({
      ...p,
      paidAmount: idx === paidByIndex ? amount : 0,
      customAmount: Number(customShares[p.id] ?? 0),
    }));
  }, [travellers, trip.travellers_total, totalToSplit, paidByIndex, customShares]);

  const splitResult = useMemo(
    () => calculateExpenseSplit(Number(totalToSplit) || 0, participantList, splitMode),
    [totalToSplit, participantList, splitMode]
  );

  const forecastBadge =
    forecast.status === 'overrun'
      ? { label: 'Projected overrun', variant: 'danger' }
      : forecast.status === 'tight'
        ? { label: 'Tight budget', variant: 'warning' }
        : forecast.status === 'on_track'
          ? { label: 'On track', variant: 'success' }
          : { label: 'No budget set', variant: 'neutral' };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Budget Forecasting */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Budget Forecast
            </CardTitle>
            <Badge variant={forecastBadge.variant}>{forecastBadge.label}</Badge>
          </div>
          <CardDescription>
            Estimate based on confirmed spending plus remaining planned itinerary items.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-[11px] uppercase text-slate-500">Projected Final Cost</p>
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                {formatCurrency(forecast.projectedFinalCost, forecast.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-[11px] uppercase text-slate-500">Per Traveller (Est.)</p>
              <p className="mt-1 text-lg font-bold text-brand-700 dark:text-brand-400">
                {formatCurrency(forecast.perTravellerProjected, forecast.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-[11px] uppercase text-slate-500">Confirmed Actual</p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {formatCurrency(forecast.actualSpent, forecast.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-[11px] uppercase text-slate-500">Remaining Planned</p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {formatCurrency(forecast.remainingPlannedCost, forecast.currency)}
              </p>
            </div>
          </div>

          {forecast.projectedOverrun > 0 && (
            <Alert variant="error" title="Projected budget overrun">
              Estimated final cost exceeds your target budget by{' '}
              <strong>{formatCurrency(forecast.projectedOverrun, forecast.currency)}</strong>.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Rounding-Safe Expense Splitter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Split className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Expense Split &amp; Balances
          </CardTitle>
          <CardDescription>
            Exact cent-level equal or custom splitting with remainder adjustment.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label={`Total (${budgetSummary.currency})`}
              type="number"
              min="0"
              step="0.01"
              value={totalToSplit}
              onChange={(e) => setTotalToSplit(e.target.value)}
            />
            <Select
              label="Split Mode"
              value={splitMode}
              onChange={(e) => setSplitMode(e.target.value)}
            >
              <option value="equal">Equal Split</option>
              <option value="custom">Custom Split</option>
            </Select>
            <Select
              label="Paid By"
              value={String(paidByIndex)}
              onChange={(e) => setPaidByIndex(Number(e.target.value))}
            >
              {participantList.map((p, idx) => (
                <option key={p.id} value={String(idx)}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>

          {splitMode === 'custom' && (
            <div className="grid gap-2 sm:grid-cols-2">
              {participantList.map((p) => (
                <Input
                  key={p.id}
                  label={`${p.label} share`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={customShares[p.id] ?? ''}
                  onChange={(e) =>
                    setCustomShares((prev) => ({ ...prev, [p.id]: e.target.value }))
                  }
                />
              ))}
            </div>
          )}

          {!splitResult.ok ? (
            <Alert variant="warning">{splitResult.error}</Alert>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
              {splitResult.allocations.map((a) => (
                <div key={a.id} className="flex items-center justify-between px-3 py-2">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{a.label}</p>
                    <p className="text-xs text-slate-500">
                      Share: {formatCurrency(a.owedAmount, budgetSummary.currency)}
                    </p>
                  </div>
                  <Badge variant={a.netBalance > 0 ? 'success' : a.netBalance < 0 ? 'warning' : 'neutral'}>
                    {a.netBalance > 0
                      ? `Gets ${formatCurrency(a.netBalance, budgetSummary.currency)}`
                      : a.netBalance < 0
                        ? `Owes ${formatCurrency(Math.abs(a.netBalance), budgetSummary.currency)}`
                        : 'Settled'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
