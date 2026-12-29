import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  PencilLine,
  ReceiptText,
  Users,
} from 'lucide-react';

import { PageHeader } from '../../../components/ui/PageHeader';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';

import { useCostCalculator } from '../context/CostCalculatorContext';
import { formatCurrency } from '../currencies';
import { SummaryStatCards } from '../components/SummaryStatCards';
import { CategoryBreakdownChart } from '../components/CategoryBreakdownChart';
import { OfficialCpiCard } from '../components/OfficialCpiCard';

export function CostCalculatorOverviewPage() {
  const {
    bundle,
    calculation,
    savedTrips,
    canPersist,
    officialCpi,
    latestCpiSync,
    cpiError,
    isLoadingCpi,
    isSupabaseConfigured,
    reloadAll,
  } = useCostCalculator();

  const trip = bundle.trip;
  const currency = calculation.primaryCurrency || trip.primary_currency || 'INR';
  const hasTripDetails = Boolean(
    trip.trip_name ||
    trip.destination_city ||
    trip.destination_country
  );

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Travel planning"
        title="True Cost Calculator"
        description="Understand your complete trip cost, plan your budget, and track expenses before you travel."
        actions={
          <Button as={Link} to="/modules/true-cost-calculator/configure">
            <PencilLine className="h-4 w-4" aria-hidden="true" />
            Configure Trip
          </Button>
        }
      />

      <section aria-label="Current trip overview">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>{trip.trip_name || 'Your trip draft'}</CardTitle>
                <CardDescription className="mt-1">
                  {hasTripDetails
                    ? [trip.origin_city, trip.destination_city, trip.destination_country]
                        .filter(Boolean)
                        .join(' → ')
                    : 'Add your destination and trip details to get started.'}
                </CardDescription>
              </div>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800 dark:bg-brand-950/60 dark:text-brand-300">
                {(trip.travel_style || 'standard').charAt(0).toUpperCase() + (trip.travel_style || 'standard').slice(1)} travel
              </span>
            </div>
          </CardHeader>

          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-5 w-5 text-brand-700 dark:text-brand-400" />
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Travel dates</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {trip.departure_date || 'Not set'} – {trip.return_date || 'Not set'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {calculation.tripDays} days · {calculation.nights} nights
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-brand-700 dark:text-brand-400" />
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Destination</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {trip.destination_city || trip.destination_country || 'Not set'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 text-brand-700 dark:text-brand-400" />
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Travellers</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {calculation.travellers.total}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {calculation.travellers.adults} adults · {calculation.travellers.children} children
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ReceiptText className="mt-0.5 h-5 w-5 text-brand-700 dark:text-brand-400" />
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Target budget</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {trip.target_budget > 0
                      ? formatCurrency(trip.target_budget, currency)
                      : 'Not set'}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Trip cost summary">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Cost summary
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Calculated from your current trip entries.
            </p>
          </div>
          <Button as={Link} to="/modules/true-cost-calculator/calculator" variant="secondary" size="sm">
            Manage expenses
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <SummaryStatCards
          calculation={calculation}
          savedTripsCount={savedTrips.length}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <CategoryBreakdownChart calculation={calculation} />

        <Card>
          <CardHeader>
            <CardTitle>Continue planning</CardTitle>
            <CardDescription>
              Jump to the next step in your travel budget workflow.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              to="/modules/true-cost-calculator/configure"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:border-brand-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Trip configuration
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Set dates, travellers, currency, and budget.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" />
            </Link>

            <Link
              to="/modules/true-cost-calculator/calculator"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:border-brand-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Add trip expenses
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Enter transport, accommodation, and daily costs.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" />
            </Link>

            <Link
              to="/modules/true-cost-calculator/analytics"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:border-brand-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Budget analytics
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Review category distribution and budget alerts.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" />
            </Link>

            <Link
              to="/modules/true-cost-calculator/reports"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:border-brand-400 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Cost reports
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Prepare a breakdown of your estimated trip costs.
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-700 dark:text-brand-400" />
            </Link>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Official CPI price-level context">
        <OfficialCpiCard
          records={officialCpi}
          latestSync={latestCpiSync}
          isLoading={isLoadingCpi}
          error={cpiError}
          isSupabaseConfigured={isSupabaseConfigured}
          onRetry={reloadAll}
        />
      </section>

      {!canPersist && (
        <EmptyState
          icon={ReceiptText}
          title="Your calculations are currently a local draft"
          description="You can configure your trip and calculate costs. Cloud saving and access to saved trips require Supabase configuration and an authenticated account."
        />
      )}
    </div>
  );
}
