import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CalendarDays,
  Car,
  Languages,
  LifeBuoy,
  MapPin,
  Pencil,
  Scale,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ConfirmDeleteModal } from '../../cost-calculator/components/ConfirmDeleteModal';
import { formatCurrency } from '../../cost-calculator/currencies';
import { TRIP_STATUS_META } from '../constants';
import { useTripPlanner } from '../context/TripPlannerContext';
import {
  getTripLifecycleStatus,
  mapDestinationToLanguageHint,
  sumItineraryEstimatedCost,
} from '../utils/tripPlannerUtils';

export function TripDetailPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const { trips, daysByTrip, itemsByTrip, isMutating, loadItinerary, removeTrip } = useTripPlanner();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const trip = trips.find((t) => t.id === tripId);

  useEffect(() => {
    if (tripId) loadItinerary(tripId);
  }, [tripId, loadItinerary]);

  const days = daysByTrip[tripId] || [];
  const items = itemsByTrip[tripId] || [];
  const plannedActivityCost = useMemo(() => sumItineraryEstimatedCost(items), [items]);

  if (!trip) {
    return (
      <EmptyState
        title="Trip not found"
        description="This trip may have been deleted or belongs to another session."
        action={
          <Button as={Link} to="/modules/unified-trip-planner">
            Back to My Trips
          </Button>
        }
      />
    );
  }

  const status = getTripLifecycleStatus(trip);
  const statusMeta = TRIP_STATUS_META[status];
  const langHint = mapDestinationToLanguageHint(trip.destination_country);

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>}
        title={trip.trip_name}
        description={[trip.origin_city, trip.destination_city, trip.destination_country].filter(Boolean).join(' → ')}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button as={Link} to="/modules/unified-trip-planner" variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              All Trips
            </Button>
            <Button as={Link} to={`/modules/unified-trip-planner/${trip.id}/itinerary`} size="sm">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Itinerary Builder
            </Button>
            <Button as={Link} to={`/modules/unified-trip-planner/${trip.id}/edit`} variant="secondary" size="sm">
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit
            </Button>
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete
            </Button>
          </div>
        }
      />

      {/* Core Metadata */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs uppercase text-slate-500">Travel Dates</p>
            <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              {trip.departure_date} – {trip.return_date}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs uppercase text-slate-500">Travellers</p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Users className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              {trip.travellers_total} ({trip.adults_count} adults, {trip.children_count} children)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs uppercase text-slate-500">Itinerary Progress</p>
            <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              {days.length} day(s) · {items.length} activity item(s)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5 pb-5">
            <p className="text-xs uppercase text-slate-500">Style</p>
            <p className="mt-1.5 text-sm font-bold capitalize text-slate-900 dark:text-slate-100">
              {trip.travel_style || 'standard'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Connected Platform Modules */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Feature 7 – True Cost Calculator */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Budget Overview (Feature 7)
            </CardTitle>
            <CardDescription>
              Reuses this trip&apos;s shared budget settings from the True Cost Calculator.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
              <div>
                <p className="text-xs text-slate-500">Target Budget</p>
                <p className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(trip.target_budget || 0, trip.primary_currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Planned Activity Costs</p>
                <p className="mt-0.5 font-bold text-brand-700 dark:text-brand-400">
                  {formatCurrency(plannedActivityCost, trip.primary_currency)}
                </p>
              </div>
            </div>
            <Button as={Link} to="/modules/true-cost-calculator" variant="secondary" size="sm">
              Open True Cost Calculator
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>

        {/* Feature 9 – Smart Travel Phrasebook */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Languages className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Language Assistance (Feature 9)
            </CardTitle>
            <CardDescription>
              Destination phrasebook support for {trip.destination_country}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-slate-600 dark:text-slate-300">
              {langHint
                ? `Suggested language for ${trip.destination_country}: ${langHint.name}.`
                : `Open the Smart Travel Phrasebook to select a local language for ${trip.destination_country}.`}
            </p>
            <Button
              as={Link}
              to={
                langHint
                  ? `/modules/smart-phrasebook/search?lang=${encodeURIComponent(langHint.code)}`
                  : '/modules/smart-phrasebook'
              }
              variant="secondary"
              size="sm"
            >
              Open Smart Travel Phrasebook
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>

        {/* Feature 8 – Fair Price Guide & Scam Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Destination Price &amp; Scam Intelligence (Feature 8)
            </CardTitle>
            <CardDescription>
              Explore Fair Price Guide tools with context for {[trip.destination_city, trip.destination_country].filter(Boolean).join(', ')}.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {[
              { to: '/modules/fair-price-guide/intelligence', icon: MapPin, label: 'Local Price Intelligence' },
              { to: '/modules/fair-price-guide/transport', icon: Car, label: 'Transport Fare Estimator' },
              { to: '/modules/fair-price-guide/scams', icon: ShieldAlert, label: 'Tourist Scam Alerts' },
              { to: '/modules/fair-price-guide/compare', icon: Scale, label: 'Price Comparison' },
            ].map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-brand-400 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
                    {link.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </Link>
              );
            })}
          </CardContent>
        </Card>

        {/* Feature 20 – Help Desk & Emergency Support */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <LifeBuoy className="h-5 w-5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                Emergency &amp; Help Desk (Feature 20)
              </CardTitle>
              <Badge variant="danger">Safety</Badge>
            </div>
            <CardDescription>
              Verified emergency portals, private incident logs, and your secure travel document vault.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Alert variant="info">
              No live emergency dispatch. Contact local emergency services directly if you need immediate assistance.
            </Alert>
            <Button as={Link} to="/modules/travel-help-desk" variant="secondary" size="sm">
              Open Help Desk &amp; Vault
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Interests & Notes */}
      {(trip.interests?.length > 0 || trip.notes) && (
        <Card>
          <CardHeader>
            <CardTitle>Interests &amp; Notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {trip.interests?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {trip.interests.map((tag) => (
                  <Badge key={tag} variant="brand" className="capitalize">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
            {trip.notes && (
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {trip.notes}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <ConfirmDeleteModal
        isOpen={confirmDelete}
        title="Delete trip"
        description={`Permanently delete "${trip.trip_name}" and all linked itinerary items?`}
        isLoading={isMutating}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          const ok = await removeTrip(trip.id);
          if (ok) navigate('/modules/unified-trip-planner');
        }}
      />
    </div>
  );
}
