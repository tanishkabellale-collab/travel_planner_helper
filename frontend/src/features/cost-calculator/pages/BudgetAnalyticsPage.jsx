import { AlertTriangle, CheckCircle2, Info, Lightbulb, TrendingUp } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { PageHeader } from '../../../components/ui/PageHeader';
import { CategoryBreakdownChart } from '../components/CategoryBreakdownChart';
import { OfficialCpiCard } from '../components/OfficialCpiCard';
import { useCostCalculator } from '../context/CostCalculatorContext';
import { formatCurrency } from '../currencies';

const SEVERITY_META = {
  critical: { variant: 'danger', icon: AlertTriangle, label: 'Action Needed' },
  warning: { variant: 'warning', icon: AlertTriangle, label: 'Warning' },
  info: { variant: 'brand', icon: Info, label: 'Insight' },
};

export function BudgetAnalyticsPage() {
  const {
    calculation,
    scenarios,
    budgetVariance,
    recommendations,
    cpiAdjustment,
    officialCpi,
    latestCpiSync,
    cpiError,
    isLoadingCpi,
    isSupabaseConfigured,
    fxCacheInfo,
    reloadAll,
  } = useCostCalculator();

  const currency = calculation.primaryCurrency || 'INR';

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Cost Intelligence"
        title="Budget Analytics, Scenarios & Recommendations"
        description="Compare Low/Expected/High scenarios, review budget vs. actual variance, inspect explainable savings recommendations, and see official MoSPI CPI inflation context."
      />

      {/* Budget vs Actual Variance */}
      <Alert
        variant={
          budgetVariance.alertLevel === 'over_budget'
            ? 'error'
            : budgetVariance.alertLevel === 'warning' || budgetVariance.alertLevel === 'caution'
              ? 'warning'
              : budgetVariance.alertLevel === 'healthy'
                ? 'success'
                : 'info'
        }
        title="Budget vs. Actual Status"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{budgetVariance.message}</span>
          {budgetVariance.actualTotal !== null && (
            <Badge variant="neutral">
              Actual logged: {formatCurrency(budgetVariance.actualTotal, currency)}
            </Badge>
          )}
        </div>
      </Alert>

      {/* Low / Expected / High Scenarios */}
      <section aria-label="Low, Expected, and High cost scenarios">
        <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-slate-100">
          Cost Scenario Comparison
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {scenarios.map((s) => (
            <Card
              key={s.id}
              className={s.id === 'expected' ? 'border-brand-400 ring-1 ring-brand-500/20' : ''}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{s.label}</CardTitle>
                  <Badge variant={s.id === 'low' ? 'success' : s.id === 'high' ? 'warning' : 'brand'}>
                    {s.deltaPct === 0 ? 'Baseline' : `${s.deltaPct > 0 ? '+' : ''}${s.deltaPct}%`}
                  </Badge>
                </div>
                <CardDescription className="text-xs">{s.assumptions}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(s.total, currency)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatCurrency(s.perPerson, currency)} / person · {formatCurrency(s.dailyAverage, currency)} / day
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <CategoryBreakdownChart calculation={calculation} showEmptyBuckets />

        {/* Explainable Recommendation Engine */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-500" aria-hidden="true" />
              Explainable Recommendations ({recommendations.length})
            </CardTitle>
            <CardDescription>
              Deterministic rule-based insights — every recommendation explains why it triggered.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendations.map((rec) => {
              const meta = SEVERITY_META[rec.severity] || SEVERITY_META.info;
              return (
                <div
                  key={rec.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {rec.title}
                    </span>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{rec.action}</p>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <strong>Why:</strong> {rec.reason}
                  </p>
                  {rec.potentialSavings > 0 && (
                    <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Potential savings: ~{formatCurrency(rec.potentialSavings, currency)}
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Inflation-Adjusted Trip Cost (MoSPI CPI) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            Inflation-Adjusted Cost Comparison (Official MoSPI CPI)
          </CardTitle>
          <CardDescription>
            Compares your current trip estimate using real MoSPI CPI index values from the same base year.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {cpiAdjustment.ok ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs text-slate-500">Baseline ({cpiAdjustment.fromPeriod})</p>
                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(cpiAdjustment.originalAmount, currency)}
                </p>
                <p className="text-xs text-slate-500">Index: {cpiAdjustment.fromIndex}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs text-slate-500">Adjusted ({cpiAdjustment.toPeriod})</p>
                <p className="mt-1 text-xl font-bold text-brand-700 dark:text-brand-400">
                  {formatCurrency(cpiAdjustment.adjustedAmount, currency)}
                </p>
                <p className="text-xs text-slate-500">Index: {cpiAdjustment.toIndex}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <p className="text-xs text-slate-500">CPI Change (Base {cpiAdjustment.baseYear}=100)</p>
                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                  {cpiAdjustment.changePct > 0 ? '+' : ''}{cpiAdjustment.changePct}%
                </p>
                <p className="text-xs text-slate-500">
                  Source: {cpiAdjustment.sourceName}
                </p>
              </div>
            </div>
          ) : (
            <Alert variant="info">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{cpiAdjustment.reason}</span>
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* FX Cache Status Notice */}
      {fxCacheInfo?.fetchedAt && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          FX cache source: <strong>{fxCacheInfo.source}</strong> · Cached at:{' '}
          {new Date(fxCacheInfo.fetchedAt).toLocaleString()}
          {fxCacheInfo.isExpired ? ' (expired — using offline fallback until refresh)' : ''}
        </p>
      )}

      <OfficialCpiCard
        records={officialCpi}
        latestSync={latestCpiSync}
        isLoading={isLoadingCpi}
        error={cpiError}
        isSupabaseConfigured={isSupabaseConfigured}
        onRetry={reloadAll}
      />
    </div>
  );
}
