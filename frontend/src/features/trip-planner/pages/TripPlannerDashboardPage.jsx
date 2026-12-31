import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CalendarRange,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ConfirmDeleteModal } from '../../cost-calculator/components/ConfirmDeleteModal';
import { formatCurrency } from '../../cost-calculator/currencies';
import { TRIP_STATUS_META } from '../constants';
import { useTripPlanner } from '../context/TripPlannerContext';
import { getTripLifecycleStatus, groupTripsByStatus } from '../utils/planner';

export function TripPlannerDashboardPage() {
  const { trips, isMutating, removeTrip } = useTripPlanner();
  const [filterTab, setFilterTab] = useState('all');
  const [pendingDelete, setPendingDelete] = useState(null);

  const grouped = useMemo(() => groupTripsByStatus(trips), [trips]);

  const visibleTrips = useMemo(() => {
    if (filterTab === 'upcoming') return grouped.upcoming;
    if (filterTab === 'ongoing') return grouped.ongoing;
    if (filterTab === 'completed') return grouped.completed;
    return trips;
  }, [filterTab, grouped, trips]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">Unified Trip Planner</Badge>}
        title="Your Trips & Itineraries"
        description="Plan trips end-to-end with day-wise itineraries, connected budgets, fair-price context, and language support."
        actions={
          <Button as={Link} to="/modules/unified-trip-planner/create">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Trip
          </Button>
        }
      />

      {/* Summary KPI Cards */}
      <section aria-label="Trip overview counts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Total Trips', trips.length, 'Saved & draft plans'],
          ['Upcoming', grouped.upcoming.length, 'Scheduled departures'],
          ['Ongoing', grouped.ongoing.length, 'Currently active'],
          ['Completed', grouped.completed.length, 'Past journeys'],
        ].map(([label, val, hint]) => (
          <Card key={label}>
            <CardContent className="pt-5 pb-5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {label}
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{val}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Next Upcoming Highlight */}
      {grouped.nextUpcoming && (
        <Card className="border-brand-200 bg-brand-50/40 dark:border-brand-800/70 dark:bg-brand-950/20">
          <CardContent className="flex flex-col justify-between gap-4 pt-6 pb-6 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <Badge variant="brand">Next Upcoming Trip</Badge>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {grouped.nextUpcoming.trip_name}
              </h2>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {[grouped.nextUpcoming.destination_city, grouped.nextUpcoming.destination_country]
                    .filter(Boolean)
                    .join(', ')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  {grouped.nextUpcoming.departure_date} – {grouped.nextUpcoming.return_date}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {grouped.nextUpcoming.travellers_total} traveller(s)
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button as={Link} to={`/modules/unified-trip-planner/${grouped.nextUpcoming.id}`} size="sm">
                View Details
              </Button>
              <Button
                as={Link}
                to={`/modules/unified-trip-planner/${grouped.nextUpcoming.id}/itinerary`}
                variant="secondary"
                size="sm"
              >
                Open Itinerary
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          ['all', `All (${trips.length})`],
          ['upcoming', `Upcoming (${grouped.upcoming.length})`],
          ['ongoing', `Ongoing (${grouped.ongoing.length})`],
          ['completed', `Completed (${grouped.completed.length})`],
        ].map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={filterTab === key ? 'primary' : 'secondary'}
            onClick={() => setFilterTab(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {/* Trip Cards */}
      {visibleTrips.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title={trips.length === 0 ? 'No trips planned yet' : `No ${filterTab} trips`}
          description={
            trips.length === 0
              ? 'Create your first trip to organize daily itineraries, link budgets, check local fair prices, and prepare travel phrases.'
              : 'Try switching status tabs or creating a new trip.'
          }
          action={
            <Button as={Link} to="/modules/unified-trip-planner/create">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Your First Trip
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visibleTrips.map((trip) => {
            const status = getTripLifecycleStatus(trip);
            const meta = TRIP_STATUS_META[status];
            return (
              <Card key={trip.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        {trip._syncState && trip._syncState !== 'synced' && (
                          <Badge variant={trip._syncState === 'conflict' ? 'danger' : 'warning'}>
                            {trip._syncState === 'conflict' ? 'Conflict' : 'Unsynced draft'}
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="mt-2 truncate">{trip.trip_name}</CardTitle>
                      <CardDescription className="mt-0.5 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {[trip.destination_city, trip.destination_country].filter(Boolean).join(', ')}
                      </CardDescription>
                    </div>
                    <Badge variant="neutral">{trip.primary_currency}</Badge>
                  </div>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/50">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Dates</p>
                      <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                        {trip.departure_date} – {trip.return_date}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Travellers</p>
                      <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                        {trip.travellers_total} ({trip.adults_count}A / {trip.children_count}C)
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-slate-500 dark:text-slate-400">Budget Overview</p>
                      <p className="mt-0.5 font-semibold text-brand-700 dark:text-brand-400">
                        Target: {formatCurrency(trip.target_budget || 0, trip.primary_currency)}
                        {trip.cached_grand_total !== null && trip.cached_grand_total !== undefined
                          ? ` · Est.: ${formatCurrency(trip.cached_grand_total, trip.primary_currency)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <Button as={Link} to={`/modules/unified-trip-planner/${trip.id}`} size="sm">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View Details
                    </Button>
                    <div className="flex items-center gap-1">
                      <Button
                        as={Link}
                        to={`/modules/unified-trip-planner/${trip.id}/edit`}
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${trip.trip_name}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${trip.trip_name}`}
                        onClick={() => setPendingDelete(trip)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(pendingDelete)}
        title="Delete trip"
        description={`Permanently delete "${pendingDelete?.trip_name}" and its itinerary?`}
        isLoading={isMutating}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) {
            await removeTrip(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
