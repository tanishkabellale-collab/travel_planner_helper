import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { cn } from '../../../utils/cn';
import { CATEGORY_VISUAL_META } from '../constants';
import { formatCurrency } from '../currencies';
import { BarChart3 } from 'lucide-react';

export function CategoryBreakdownChart({
  calculation,
  title = 'Expense Category Breakdown',
  description = 'Non-overlapping distribution across travel cost categories, taxes, hidden charges, and contingency.',
  showEmptyBuckets = false,
}) {
  const currency = calculation?.primaryCurrency || 'USD';
  const rows = (calculation?.categoryBreakdown || []).filter((c) =>
    showEmptyBuckets ? true : c.amount > 0
  );
  const maxAmount = rows.reduce((m, r) => (r.amount > m ? r.amount : m), 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No expense categories calculated yet"
            description="Add transportation, accommodation, or daily expenses to visualize your cost distribution."
            className="py-10"
          />
        ) : (
          <div className="space-y-4">
            {/* Stacked Overview Bar */}
            {calculation.grandTotal > 0 && (
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="img"
                aria-label="Category proportion stacked bar"
              >
                {rows
                  .filter((r) => r.sharePct > 0)
                  .map((cat) => {
                    const meta = CATEGORY_VISUAL_META[cat.key] || CATEGORY_VISUAL_META.other;
                    return (
                      <div
                        key={cat.key}
                        className={cn('h-full transition-all', meta.barClass)}
                        style={{ width: `${Math.max(cat.sharePct, 1)}%` }}
                        title={`${cat.label}: ${formatCurrency(cat.amount, currency)} (${cat.sharePct}%)`}
                      />
                    );
                  })}
              </div>
            )}

            {/* Detailed Category Bars */}
            <div className="space-y-3">
              {rows.map((cat) => {
                const meta = CATEGORY_VISUAL_META[cat.key] || CATEGORY_VISUAL_META.other;
                const widthPct = maxAmount > 0 ? Math.round((cat.amount / maxAmount) * 100) : 0;

                return (
                  <div key={cat.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                        <span className={cn('h-2.5 w-2.5 rounded-full', meta.dotClass)} aria-hidden="true" />
                        {cat.label}
                      </span>
                      <span className="text-right font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(cat.amount, currency)}{' '}
                        <span className="ml-1 text-xs font-normal text-slate-500 dark:text-slate-400">
                          ({cat.sharePct}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={cn('h-full rounded-full transition-all duration-200', meta.barClass)}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
