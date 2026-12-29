import { Link, NavLink, Outlet } from 'react-router-dom';
import { Calculator, CheckCircle2, CloudOff, PlusCircle, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Spinner } from '../../../components/ui/Spinner';
import { cn } from '../../../utils/cn';
import { CALC_NAV_ITEMS } from '../constants';
import { formatCurrency } from '../currencies';
import { useCostCalculator } from '../context/CostCalculatorContext';
import { DemoScenariosDrawer } from './DemoScenariosDrawer';

export function CostCalculatorShell() {
  const {
    bundle,
    calculation,
    canPersist,
    isSavedTrip,
    isSupabaseConfigured,
    isAuthenticated,
    isLoadingInitial,
    loadError,
    actionError,
    actionSuccess,
    clearFeedback,
    reloadAll,
    startNewDraft,
    setManualRateForPair,
  } = useCostCalculator();

  const [showDemoDrawer, setShowDemoDrawer] = useState(false);

  const activeCurrency = calculation?.primaryCurrency || bundle.trip?.primary_currency || 'INR';
  const currencyErrors = calculation?.validation?.currencyErrors || [];
  const missingCurrencies = [...new Set(currencyErrors.map((e) => e.currency).filter(Boolean))];

  return (
    <div className="space-y-6">
      {/* Sub-navigation & active trip bar */}
      <div className="print:hidden space-y-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-(--shadow-subtle) dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="True Cost Calculator sections" className="flex flex-wrap items-center gap-1">
            {CALC_NAV_ITEMS.map((item) => (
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

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDemoDrawer(true)}
              aria-label="Browse 20 demo scenarios"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              20 Demo Scenarios
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => startNewDraft(activeCurrency)}
            >
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              New Draft
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <Calculator className="h-3.5 w-3.5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {bundle.trip?.trip_name || 'Unsaved Trip Draft'}
            </span>
            <Badge variant="brand">{activeCurrency}</Badge>
            <span className="text-slate-500 dark:text-slate-400">
              {calculation.tripDays} days · {calculation.travellers.total} traveller(s) · Est.{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {formatCurrency(calculation.grandTotal, activeCurrency)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isSavedTrip && canPersist ? (
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Saved in Supabase
              </Badge>
            ) : (
              <Badge variant="warning">
                <CloudOff className="h-3 w-3" aria-hidden="true" />
                Unsaved Local Draft
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Honest Persistence / Auth Notices */}
      {!isSupabaseConfigured && (
        <div className="print:hidden">
          <Alert variant="warning" title="Supabase persistence not configured">
            You can test calculations in an unsaved local draft, but cloud saving, currency reference rates, and saved trips require{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5 text-xs dark:bg-amber-900/50">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5 text-xs dark:bg-amber-900/50">
              VITE_SUPABASE_ANON_KEY
            </code>
            .
          </Alert>
        </div>
      )}

      {isSupabaseConfigured && !isAuthenticated && (
        <div className="print:hidden">
          <Alert variant="info" title="Sign in to save trips to your account">
            Calculations run locally in draft mode.{' '}
            <Link to="/login" className="font-semibold underline hover:no-underline">
              Sign in
            </Link>{' '}
            to save trips, access previous estimates, and sync budgets securely via Supabase RLS.
          </Alert>
        </div>
      )}

      {missingCurrencies.length > 0 && (
        <div className="print:hidden">
          <Alert variant="warning" title="Missing exchange rate for multi-currency conversion">
            No reference rate is loaded for {missingCurrencies.join(', ')} → {activeCurrency}. Go to{' '}
            <Link to="/modules/true-cost-calculator/configure" className="font-semibold underline">
              Trip Config
            </Link>{' '}
            to supply a manual exchange rate, or click to set 1:1 placeholder while editing:{' '}
            {missingCurrencies.map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setManualRateForPair(cur, activeCurrency, 1)}
                className="ml-2 inline-flex rounded border border-amber-400 bg-white px-2 py-0.5 text-xs font-semibold text-amber-900 hover:bg-amber-50 dark:bg-slate-900 dark:text-amber-200"
              >
                Set {cur}→{activeCurrency} rate = 1
              </button>
            ))}
          </Alert>
        </div>
      )}

      {actionError && (
        <div className="print:hidden">
          <Alert variant="error" title="Action failed">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{actionError}</span>
              <button type="button" onClick={clearFeedback} className="text-xs font-semibold underline">
                Dismiss
              </button>
            </div>
          </Alert>
        </div>
      )}

      {actionSuccess && (
        <div className="print:hidden">
          <Alert variant="success" title="Updated">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{actionSuccess}</span>
              <button type="button" onClick={clearFeedback} className="text-xs font-semibold underline">
                Dismiss
              </button>
            </div>
          </Alert>
        </div>
      )}

      {isLoadingInitial ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <Spinner size="lg" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Loading True Cost Calculator workspace...
          </p>
        </div>
      ) : loadError ? (
        <ErrorState
          title="Could not load Cost Calculator"
          description={loadError}
          onRetry={reloadAll}
        />
      ) : (
        <Outlet />
      )}

      {showDemoDrawer && (
        <DemoScenariosDrawer onClose={() => setShowDemoDrawer(false)} />
      )}
    </div>
  );
}
