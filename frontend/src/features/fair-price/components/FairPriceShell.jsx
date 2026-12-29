import { NavLink, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { cn } from '../../../utils/cn';
import { FAIR_PRICE_NAV_ITEMS } from '../constants';
import { useFairPrice } from '../context/FairPriceContext';

export function FairPriceShell() {
  const {
    isLoading,
    isUsingDemoData,
    loadNotice,
    actionError,
    actionSuccess,
    clearFeedback,
  } = useFairPrice();

  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-(--shadow-subtle) dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Fair Price Guide sections" className="flex flex-wrap items-center gap-1">
            {FAIR_PRICE_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
                    isActive
                      ? 'bg-brand-50 text-brand-800 dark:bg-brand-950/70 dark:text-brand-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            <Badge variant={isUsingDemoData ? 'warning' : 'success'}>
              {isUsingDemoData ? 'DEMO DATA Active' : 'Supabase Live'}
            </Badge>
          </div>
        </div>
      </div>

      {loadNotice && (
        <Alert variant="warning" title="Data source notice">
          {loadNotice}
        </Alert>
      )}

      {actionError && (
        <Alert variant="error" title="Action failed">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{actionError}</span>
            <button type="button" onClick={clearFeedback} className="text-xs font-semibold underline">
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {actionSuccess && (
        <Alert variant="success" title="Updated">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{actionSuccess}</span>
            <button type="button" onClick={clearFeedback} className="text-xs font-semibold underline">
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <Spinner size="lg" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Loading Fair Price Guide &amp; Scam Alerts...
          </p>
        </div>
      ) : (
        <Outlet />
      )}
    </div>
  );
}
