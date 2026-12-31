import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Calendar,
  CalendarDays,
  Car,
  FileDown,
  Languages,
  LifeBuoy,
  MapPin,
  Pencil,
  Plus,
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
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { ConfirmDeleteModal } from '../../cost-calculator/components/ConfirmDeleteModal';
import { formatCurrency } from '../../cost-calculator/currencies';
import { DestinationIntelligenceCard } from '../components/DestinationIntelligenceCard';
import { ExpenseSplitCard } from '../components/ExpenseSplitCard';
import { GroupCollaborationCard } from '../components/GroupCollaborationCard';
import { BookingsManagerCard } from '../components/BookingsManagerCard';
import { ReadinessAndRiskCard } from '../components/ReadinessAndRiskCard';
import { TRIP_STATUS_META } from '../constants';
import { useTripPlanner } from '../context/TripPlannerContext';
import {
  buildBookingsCsv,
  buildExpensesCsv,
  buildItineraryCsv,
  buildItineraryIcs,
  downloadCsvFile,
  downloadIcsFile,
  downloadItineraryPdf,
} from '../utils/exportItinerary';
import {
  computePlannerBudgetSummary,
  getTripLifecycleStatus,
  mapDestinationToLanguageHint,
} from '../utils/planner';

export function TripDetailPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const {
    trips,
    daysByTrip,
    itemsByTrip,
    bundlesByTrip,
    currencyRates,
    isMutating,
    loadItinerary,
    removeTrip,
    addTraveller,
    removeTraveller,
    addAttraction,
    updateAttractionPriority,
    removeAttraction,
    addInvitation,
    revokeInvitation,
    addSharedNote,
    addBooking,
    removeBooking,
    addChecklistItem,
    toggleChecklistItem,
    removeChecklistItem,
    updateContingency,
  } = useTripPlanner();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [exportNotice, setExportNotice] = useState(null);
  const [travellerLabel, setTravellerLabel] = useState('');
  const [travellerType, setTravellerType] = useState('adult');

  const trip = trips.find((t) => t.id === tripId);

  useEffect(() => {
    if (tripId) loadItinerary(tripId);
  }, [tripId, loadItinerary]);

  const days = daysByTrip[tripId] || [];
  const items = itemsByTrip[tripId] || [];
  const bundle = bundlesByTrip[tripId] || null;
  const travellers = bundle?.travellers || [];

  const budgetSummary = useMemo(
    () => (trip ? computePlannerBudgetSummary(trip, items, bundle, currencyRates) : null),
    [trip, items, bundle, currencyRates]
  );

  if (!trip || !budgetSummary) {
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
  const isOverBudget = budgetSummary.targetBudget > 0 && budgetSummary.remainingBudget < 0;

  function handleExportPdf() {
    setExportNotice(null);
    downloadItineraryPdf({
      trip,
      days,
      items,
      budgetSummary,
      travellers,
      bookings: trip.bookings || [],
    });
    setExportNotice('Downloaded PDF itinerary file.');
  }

  function handleExportIcs() {
    setExportNotice(null);
    const { icsContent, exportedEvents, skippedEvents } = buildItineraryIcs({
      trip,
      days,
      items,
    });
    if (exportedEvents === 0) {
      setExportNotice('Add at least one itinerary day with a calendar date and activity to export an .ics file.');
      return;
    }
    downloadIcsFile(trip.trip_name, icsContent);
    if (skippedEvents > 0) {
      setExportNotice(`Exported ${exportedEvents} event(s); skipped ${skippedEvents} item(s) missing a calendar date.`);
    } else {
      setExportNotice(`Exported ${exportedEvents} calendar event(s) to .ics.`);
    }
  }

  async function handleAddTraveller(e) {
    e.preventDefault();
    const label = travellerLabel.trim();
    if (!label) return;
    await addTraveller(trip.id, { label, traveller_type: travellerType });
    setTravellerLabel('');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            {trip._syncState && trip._syncState !== 'synced' && (
              <Badge variant={trip._syncState === 'conflict' ? 'danger' : 'warning'}>
                {trip._syncState === 'conflict' ? 'Sync conflict' : 'Local draft (unsynced)'}
              </Badge>
            )}
          </div>
        }
        title={trip.trip_name}
        description={[trip.origin_city, trip.destination_city, trip.destination_country]
          .filter(Boolean)
          .join(' → ')}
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
            <Button variant="secondary" size="sm" onClick={handleExportPdf}>
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Export PDF
            </Button>
            <Button variant="secondary" size="sm" onClick={handleExportIcs}>
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Export .ics
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                downloadCsvFile(
                  `${trip.trip_name}-itinerary`,
                  buildItineraryCsv(trip, days, items)
                );
                setExportNotice('Downloaded itinerary CSV.');
              }}
            >
              Itinerary CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                downloadCsvFile(
                  `${trip.trip_name}-bookings`,
                  buildBookingsCsv(trip.bookings || [])
                );
                setExportNotice('Downloaded bookings CSV.');
              }}
            >
              Bookings CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                downloadCsvFile(
                  `${trip.trip_name}-expenses`,
                  buildExpensesCsv(trip, bundle?.expenses || [], items)
                );
                setExportNotice('Downloaded expenses CSV.');
              }}
            >
              Expenses CSV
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

      {exportNotice && (
        <Alert variant="info" title="Export status">
          {exportNotice}
        </Alert>
      )}

      {/* Core Metadata */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Travel Dates</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {trip.departure_date} – {trip.return_date}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {budgetSummary.tripDays} day(s)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Travellers</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Users className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              {trip.travellers_total} ({trip.adults_count}A / {trip.children_count}C)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Itinerary Progress</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              {days.length} day(s) · {items.length} activity item(s)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Travel Style</p>
            <p className="mt-1 text-sm font-bold capitalize text-slate-900 dark:text-slate-100">
              {trip.travel_style || 'standard'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Connected Platform Modules */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Feature 7 – Full True Cost Calculator Budget Integration */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
                  Budget Overview (Feature 7)
                </CardTitle>
                <CardDescription>
                  Computed directly via the True Cost Calculator engine in {budgetSummary.currency}.
                  {budgetSummary.hasLinkedBundle
                    ? ' Includes linked transport, accommodation, and expense entries.'
                    : ' Showing planned itinerary estimates until Feature 7 expenses are added.'}
                </CardDescription>
              </div>
              <Button as={Link} to="/modules/true-cost-calculator" variant="secondary" size="sm">
                Open True Cost Calculator
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {budgetSummary.currencyErrors.length > 0 && (
              <Alert variant="warning" title="Missing exchange rates">
                Some expenses could not be converted to {budgetSummary.currency}. Update exchange rates in the True Cost Calculator.
              </Alert>
            )}
            {budgetSummary.warnings.map((w, idx) => (
              <Alert
                key={`${w.code}-${idx}`}
                variant={w.level === 'danger' ? 'error' : w.level === 'warning' ? 'warning' : 'info'}
              >
                {w.message}
              </Alert>
            ))}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] uppercase text-slate-500">Planned Budget</p>
                <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                  {budgetSummary.targetBudget > 0
                    ? formatCurrency(budgetSummary.targetBudget, budgetSummary.currency)
                    : 'Not set'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] uppercase text-slate-500">Estimated Total</p>
                <p className="mt-1 text-base font-bold text-brand-700 dark:text-brand-400">
                  {formatCurrency(budgetSummary.estimatedTotal, budgetSummary.currency)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] uppercase text-slate-500">Confirmed Actual</p>
                <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                  {budgetSummary.confirmedTotal !== null
                    ? formatCurrency(budgetSummary.confirmedTotal, budgetSummary.currency)
                    : 'None recorded'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] uppercase text-slate-500">Remaining</p>
                <p
                  className={`mt-1 text-base font-bold ${
                    isOverBudget
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {budgetSummary.targetBudget > 0
                    ? formatCurrency(budgetSummary.remainingBudget, budgetSummary.currency)
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] uppercase text-slate-500">Daily Average</p>
                <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrency(budgetSummary.dailyAverage, budgetSummary.currency)}
                </p>
              </div>
            </div>

            {budgetSummary.targetBudget > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Budget Utilization</span>
                  <span className="font-semibold">{budgetSummary.utilizationPct.toFixed(1)}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      budgetSummary.utilizationPct > 100
                        ? 'bg-rose-600'
                        : budgetSummary.utilizationPct > 90
                          ? 'bg-amber-500'
                          : 'bg-brand-600'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, budgetSummary.utilizationPct))}%` }}
                  />
                </div>
              </div>
            )}

            {budgetSummary.categoryBreakdown.some((c) => c.amount > 0) && (
              <div className="grid gap-2 pt-2 sm:grid-cols-2 lg:grid-cols-3">
                {budgetSummary.categoryBreakdown
                  .filter((c) => c.amount > 0)
                  .map((cat) => (
                    <div
                      key={cat.key}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <span className="text-slate-600 dark:text-slate-300">{cat.label}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(cat.amount, budgetSummary.currency)} ({cat.sharePct}%)
                      </span>
                    </div>
                  ))}
              </div>
            )}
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

        {/* Travellers (shared trip_travellers table) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Travellers
            </CardTitle>
            <CardDescription>
              Stored in the shared <code className="text-xs">trip_travellers</code> table.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {travellers.length > 0 && (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {travellers.map((t) => (
                  <li key={t.id} className="flex items-center justify-between px-3 py-2 text-sm">
                    <span>
                      <strong className="text-slate-900 dark:text-slate-100">{t.label}</strong>{' '}
                      <Badge variant="neutral" className="ml-1 capitalize">{t.traveller_type}</Badge>
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove traveller ${t.label}`}
                      onClick={() => removeTraveller(trip.id, t.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddTraveller} className="grid gap-2 sm:grid-cols-[1fr_110px_auto] sm:items-end">
              <Input
                label="Traveller Label"
                placeholder="e.g. Alex"
                value={travellerLabel}
                onChange={(e) => setTravellerLabel(e.target.value)}
              />
              <Select
                label="Type"
                value={travellerType}
                onChange={(e) => setTravellerType(e.target.value)}
              >
                <option value="adult">Adult</option>
                <option value="child">Child</option>
              </Select>
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </form>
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

      {/* Module 5: Booking & Reservation Organiser */}
      <BookingsManagerCard
        bookings={trip.bookings || []}
        primaryCurrency={trip.primary_currency}
        onAddBooking={(bk) => addBooking(trip.id, bk)}
        onDeleteBooking={(bkId) => removeBooking(trip.id, bkId)}
      />

      {/* Modules 6 & 7: Document Readiness & Risk/Contingency Planning */}
      <ReadinessAndRiskCard
        trip={trip}
        bookings={trip.bookings || []}
        checklist={trip.checklist || []}
        contingency={trip.contingency || {}}
        onAddChecklistItem={(item) => addChecklistItem(trip.id, item)}
        onToggleChecklistItem={(id) => toggleChecklistItem(trip.id, id)}
        onRemoveChecklistItem={(id) => removeChecklistItem(trip.id, id)}
        onUpdateContingency={(patch) => updateContingency(trip.id, patch)}
      />

      {/* Module 3: Budget Forecast & Rounding-Safe Expense Splitting */}
      <ExpenseSplitCard
        trip={trip}
        budgetSummary={budgetSummary}
        itineraryItems={items}
        travellers={travellers}
      />

      {/* Module 4: Group Trip Collaboration */}
      <GroupCollaborationCard
        invitations={trip.invitations || []}
        sharedNotes={trip.shared_notes || []}
        currentRole="owner"
        onInvite={(inv) => addInvitation(trip.id, inv)}
        onRevokeInvite={(invId) => revokeInvitation(trip.id, invId)}
        onAddNote={(note) => addSharedNote(trip.id, note)}
      />

      {/* Module 1: Rule-Based Trip Planning Assistant & Saved Attractions */}
      <DestinationIntelligenceCard
        trip={trip}
        attractions={trip.saved_attractions || []}
        onSaveAttraction={(attr) => addAttraction(trip.id, attr)}
        onUpdatePriority={(id, priority) => updateAttractionPriority(trip.id, id, priority)}
        onDeleteAttraction={(id) => removeAttraction(trip.id, id)}
      />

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
