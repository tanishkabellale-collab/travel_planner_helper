import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { formatCurrency } from '../../cost-calculator/currencies';
import { useTripPlanner } from '../context/TripPlannerContext';
import { computeTripAnalytics } from '../utils/analytics';

export function TripAnalyticsPage() {
  const { trips } = useTripPlanner();
  const [destination, setDestination] = useState('');
  const [status, setStatus] = useState('');
  const [travelStyle, setTravelStyle] = useState('');

  const summary = useMemo(
    () => computeTripAnalytics(trips, { destination, status, travelStyle }),
    [trips, destination, status, travelStyle]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">Analytics</Badge>}
        title="Trip Analytics Dashboard"
        description="Metrics calculated strictly from your stored and local draft trips — zero fabricated values."
      />

      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Filter by Destination"
              placeholder="City or country..."
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
            <Select label="Trip Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
            </Select>
            <Select label="Travel Style" value={travelStyle} onChange={(e) => setTravelStyle(e.target.value)}>
              <option value="">All styles</option>
              <option value="budget">Budget</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
              <option value="luxury">Luxury</option>
              <option value="adventure">Adventure</option>
              <option value="family">Family</option>
              <option value="cultural">Cultural</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {summary.hasMixedCurrencies && (
        <Alert variant="warning" title="Mixed currencies detected">
          Filtered trips use multiple currencies. Filter by a single currency before summing total planned budgets directly.
        </Alert>
      )}

      {summary.totalTrips === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No trips match these filters"
          description="Create trips or clear filters to view duration, destination, and budget analytics."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Total Trips', summary.totalTrips, `${summary.upcomingCount} upcoming · ${summary.completedCount} completed`],
              ['Avg Duration', `${summary.averageDurationDays} days`, 'Across filtered trips'],
              ['Total Planned Budget', formatCurrency(summary.totalPlannedBudget, summary.primaryCurrency), summary.hasMixedCurrencies ? 'Mixed currencies' : summary.primaryCurrency],
              ['Avg / Traveller', formatCurrency(summary.averageBudgetPerTraveller, summary.primaryCurrency), `Avg/trip: ${formatCurrency(summary.averageBudgetPerTrip, summary.primaryCurrency)}`],
            ].map(([label, val, hint]) => (
              <Card key={label}>
                <CardContent className="pt-5 pb-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{val}</p>
                  <p className="mt-1 text-xs text-slate-500">{hint}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Most Visited Destinations</CardTitle>
                <CardDescription>Ranked by number of trips.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {summary.topDestinations.map((d) => (
                  <div key={d.label} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{d.label}</span>
                      <span className="text-slate-500">{d.count} trip(s)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-brand-600"
                        style={{ width: `${Math.round((d.count / summary.totalTrips) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Travel Styles Breakdown</CardTitle>
                <CardDescription>Distribution across your planned trips.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {summary.topTravelStyles.map((s) => (
                  <div key={s.label} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium capitalize text-slate-800 dark:text-slate-200">{s.label}</span>
                      <span className="text-slate-500">{s.count} trip(s)</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-cyan-600"
                        style={{ width: `${Math.round((s.count / summary.totalTrips) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
