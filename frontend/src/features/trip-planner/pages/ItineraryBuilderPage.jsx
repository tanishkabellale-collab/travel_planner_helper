import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Calendar,
  Clock,
  Copy,
  FileDown,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Select } from '../../../components/ui/Select';
import { formatCurrency } from '../../cost-calculator/currencies';
import { ITINERARY_CATEGORIES, ITINERARY_STATUS_MAP, ITINERARY_STATUSES } from '../constants';
import { useTripPlanner } from '../context/TripPlannerContext';
import {
  buildItineraryIcs,
  downloadIcsFile,
  downloadItineraryPdf,
} from '../utils/exportItinerary';
import { createRoutingAdapter } from '../utils/routingAdapter';
import {
  computePlannerBudgetSummary,
  formatTimeShort,
  sortItineraryItems,
  sumItineraryEstimatedCost,
  validateItineraryItem,
  validateItinerarySchedule,
} from '../utils/planner';

function makeEmptyActivity() {
  return {
    title: '',
    description: '',
    location: '',
    start_time: '',
    end_time: '',
    estimated_cost: '0',
    category: 'sightseeing',
    status: 'planned',
    notes: '',
  };
}

export function ItineraryBuilderPage() {
  const { tripId } = useParams();
  const {
    trips,
    daysByTrip,
    itemsByTrip,
    bundlesByTrip,
    currencyRates,
    isMutating,
    loadItinerary,
    addDay,
    removeDay,
    saveActivity,
    removeActivity,
    moveActivity,
    duplicateActivity,
    moveActivityToDay,
    canUndoItinerary,
    undoLastItineraryChange,
    addUnavailablePeriod,
    removeUnavailablePeriod,
  } = useTripPlanner();

  const trip = trips.find((t) => t.id === tripId);
  const days = daysByTrip[tripId] || [];
  const allItems = itemsByTrip[tripId] || [];
  const bundle = bundlesByTrip[tripId] || null;

  const [selectedDayId, setSelectedDayId] = useState('');
  const [newDayTitle, setNewDayTitle] = useState('');
  const [newDayDate, setNewDayDate] = useState('');
  const [exportTimezone, setExportTimezone] = useState('');
  const [exportNotice, setExportNotice] = useState(null);
  const [routeNotice, setRouteNotice] = useState(null);
  const [blockedLabel, setBlockedLabel] = useState('');
  const [blockedStart, setBlockedStart] = useState('13:00');
  const [blockedEnd, setBlockedEnd] = useState('14:00');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [activityForm, setActivityForm] = useState(makeEmptyActivity);
  const [activityErrors, setActivityErrors] = useState({});

  useEffect(() => {
    if (tripId) loadItinerary(tripId);
  }, [tripId, loadItinerary]);

  const activeDay = days.find((d) => d.id === selectedDayId) || days[0] || null;

  const dayItems = useMemo(
    () =>
      activeDay
        ? sortItineraryItems(allItems.filter((i) => i.itinerary_day_id === activeDay.id))
        : [],
    [activeDay, allItems]
  );

  const scheduleWarnings = useMemo(
    () =>
      trip
        ? validateItinerarySchedule(trip, days, allItems, {
            unavailablePeriods: trip.unavailable_periods || [],
          })
        : [],
    [trip, days, allItems]
  );
  const dayWarnings = useMemo(
    () => (activeDay ? scheduleWarnings.filter((w) => w.dayId === activeDay.id) : []),
    [activeDay, scheduleWarnings]
  );
  const dayTotal = useMemo(() => sumItineraryEstimatedCost(dayItems), [dayItems]);

  if (!trip) {
    return (
      <EmptyState
        title="Trip not found"
        description="Select a valid trip to plan its day-wise itinerary."
        action={
          <Button as={Link} to="/modules/unified-trip-planner">
            Back to My Trips
          </Button>
        }
      />
    );
  }

  async function handleAddDay(e) {
    e.preventDefault();
    const nextNum = days.length > 0 ? Math.max(...days.map((d) => Number(d.day_number))) + 1 : 1;
    const created = await addDay(tripId, {
      day_number: nextNum,
      title: newDayTitle || `Day ${nextNum}`,
      date: newDayDate || null,
    });
    setSelectedDayId(created.id);
    setNewDayTitle('');
    setNewDayDate('');
  }

  function openNewActivity() {
    setEditingId(null);
    setActivityForm(makeEmptyActivity());
    setActivityErrors({});
    setFormOpen(true);
  }

  function openEditActivity(item) {
    setEditingId(item.id);
    setActivityForm({
      title: item.title || '',
      description: item.description || '',
      location: item.location || '',
      start_time: formatTimeShort(item.start_time),
      end_time: formatTimeShort(item.end_time),
      estimated_cost: String(item.estimated_cost ?? 0),
      category: item.category || 'sightseeing',
      status: item.status || 'planned',
      notes: item.notes || '',
    });
    setActivityErrors({});
    setFormOpen(true);
  }

  async function handleSaveActivity(e) {
    e.preventDefault();
    if (!activeDay) return;
    const errors = validateItineraryItem(activityForm);
    if (Object.keys(errors).length > 0) {
      setActivityErrors(errors);
      return;
    }

    setActivityErrors({});
    await saveActivity(tripId, activeDay.id, activityForm, editingId);
    setFormOpen(false);
    setEditingId(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="brand">Itinerary Builder</Badge>}
        title={`${trip.trip_name} — Itinerary`}
        description="Build a chronological day-wise plan with activities, time windows, statuses, and estimated costs."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setExportNotice(null);
                const summary = computePlannerBudgetSummary(trip, allItems, bundle, currencyRates);
                downloadItineraryPdf({
                  trip,
                  days,
                  items: allItems,
                  budgetSummary: summary,
                  travellers: bundle?.travellers || [],
                  bookings: trip.bookings || [],
                });
                setExportNotice('Downloaded PDF itinerary file.');
              }}
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Export PDF
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setExportNotice(null);
                const res = buildItineraryIcs({
                  trip,
                  days,
                  items: allItems,
                  timezone: exportTimezone,
                });
                if (res.exportedEvents === 0) {
                  setExportNotice('Add at least one day with a date and activity before exporting .ics.');
                  return;
                }
                downloadIcsFile(trip.trip_name, res.icsContent);
                setExportNotice(`Exported ${res.exportedEvents} event(s) to .ics.`);
              }}
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Export .ics
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                const adapter = createRoutingAdapter();
                const res = await adapter.estimateDayRoute(dayItems, 'driving');
                setRouteNotice(res.message);
              }}
            >
              Route Check
            </Button>
            <Button as={Link} to={`/modules/unified-trip-planner/${trip.id}`} variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Trip Details
            </Button>
          </div>
        }
      />

      {exportNotice && (
        <Alert variant="info" title="Export status">
          {exportNotice}
        </Alert>
      )}

      {routeNotice && (
        <Alert variant="warning" title="Route-aware planning status">
          {routeNotice}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Day Selector & Add Day */}
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Itinerary Days</CardTitle>
            <CardDescription>{days.length} day(s) configured</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {days.map((day) => {
                const isActive = activeDay?.id === day.id;
                const count = allItems.filter((i) => i.itinerary_day_id === day.id).length;
                return (
                  <div
                    key={day.id}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors ${
                      isActive
                        ? 'border-brand-500 bg-brand-50 text-brand-900 dark:border-brand-600 dark:bg-brand-950/50 dark:text-brand-200'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDayId(day.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-semibold">
                        Day {day.day_number}{day.title && day.title !== `Day ${day.day_number}` ? `: ${day.title}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {day.date || 'No date'} · {count} item(s)
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete Day ${day.day_number}`}
                      onClick={() => removeDay(tripId, day.id)}
                      className="ml-2 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddDay} className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Input
                label="New Day Title"
                placeholder="e.g. Old City & Markets"
                value={newDayTitle}
                onChange={(e) => setNewDayTitle(e.target.value)}
              />
              <Input
                label="Date (Optional)"
                type="date"
                value={newDayDate}
                onChange={(e) => setNewDayDate(e.target.value)}
              />
              <Button type="submit" size="sm" className="w-full" isLoading={isMutating}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Day {days.length + 1}
              </Button>
            </form>
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Unavailable Periods
              </p>
              {(trip.unavailable_periods || []).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800">
                  <span>
                    <strong>{p.label}</strong> ({p.start_time}–{p.end_time})
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${p.label}`}
                    onClick={() => removeUnavailablePeriod(tripId, p.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
              <div className="grid gap-1.5">
                <Input
                  label="Block Label"
                  placeholder="e.g. Check-in / Rest"
                  value={blockedLabel}
                  onChange={(e) => setBlockedLabel(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    label="From"
                    type="time"
                    value={blockedStart}
                    onChange={(e) => setBlockedStart(e.target.value)}
                  />
                  <Input
                    label="To"
                    type="time"
                    value={blockedEnd}
                    onChange={(e) => setBlockedEnd(e.target.value)}
                  />
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (!blockedLabel.trim()) return;
                    addUnavailablePeriod(tripId, {
                      id: `blk-${Date.now()}`,
                      day_id: activeDay?.id,
                      label: blockedLabel.trim(),
                      start_time: blockedStart,
                      end_time: blockedEnd,
                    });
                    setBlockedLabel('');
                  }}
                >
                  Add Unavailable Period
                </Button>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Select
                label="Calendar Export Timezone"
                value={exportTimezone}
                onChange={(e) => setExportTimezone(e.target.value)}
              >
                <option value="">Floating local time</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                <option value="Asia/Bangkok">Asia/Bangkok (ICT)</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                <option value="Europe/London">Europe/London</option>
                <option value="Europe/Paris">Europe/Paris</option>
                <option value="America/New_York">America/New_York</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Active Day Timeline */}
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>
                {activeDay
                  ? `Day ${activeDay.day_number}${activeDay.title && activeDay.title !== `Day ${activeDay.day_number}` ? ` — ${activeDay.title}` : ''}`
                  : 'Select or Add a Day'}
              </CardTitle>
              <CardDescription>
                {activeDay
                  ? `Day total estimate: ${formatCurrency(dayTotal, trip.primary_currency)}`
                  : 'Create your first itinerary day on the left to start adding activities.'}
              </CardDescription>
            </div>
            {activeDay && (
              <div className="flex flex-wrap items-center gap-2">
                {canUndoItinerary && (
                  <Button size="sm" variant="secondary" onClick={undoLastItineraryChange}>
                    <Undo2 className="h-4 w-4" aria-hidden="true" />
                    Undo
                  </Button>
                )}
                <Button size="sm" onClick={openNewActivity}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Activity
                </Button>
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-4">
            {dayWarnings.length > 0 && (
              <div className="space-y-2" aria-label="Rule-based itinerary validation checks">
                {dayWarnings.map((w, idx) => (
                  <Alert
                    key={`${w.code}-${w.itemId || idx}`}
                    variant={w.severity === 'error' ? 'error' : w.severity === 'warning' ? 'warning' : 'info'}
                    title={`Schedule check (${w.code.replace(/_/g, ' ').toLowerCase()})`}
                  >
                    {w.message}
                  </Alert>
                ))}
              </div>
            )}

            {formOpen && activeDay && (
              <form
                onSubmit={handleSaveActivity}
                className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-800/60 dark:bg-brand-950/20"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {editingId ? 'Edit Activity' : 'Add Activity'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Activity Title"
                    required
                    placeholder="e.g. Visit Amber Fort"
                    value={activityForm.title}
                    error={activityErrors.title}
                    onChange={(e) => setActivityForm((f) => ({ ...f, title: e.target.value }))}
                  />
                  <Input
                    label="Location"
                    placeholder="Neighborhood or venue"
                    value={activityForm.location}
                    onChange={(e) => setActivityForm((f) => ({ ...f, location: e.target.value }))}
                  />
                  <Input
                    label="Start Time"
                    type="time"
                    value={activityForm.start_time}
                    error={activityErrors.startTime}
                    onChange={(e) => setActivityForm((f) => ({ ...f, start_time: e.target.value }))}
                  />
                  <Input
                    label="End Time"
                    type="time"
                    value={activityForm.end_time}
                    error={activityErrors.endTime}
                    onChange={(e) => setActivityForm((f) => ({ ...f, end_time: e.target.value }))}
                  />
                  <Select
                    label="Category"
                    value={activityForm.category}
                    onChange={(e) => setActivityForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {ITINERARY_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Status"
                    value={activityForm.status}
                    onChange={(e) => setActivityForm((f) => ({ ...f, status: e.target.value }))}
                  >
                    {ITINERARY_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label={`Estimated Cost (${trip.primary_currency})`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={activityForm.estimated_cost}
                    error={activityErrors.estimatedCost}
                    onChange={(e) => setActivityForm((f) => ({ ...f, estimated_cost: e.target.value }))}
                  />
                  <Input
                    label="Description"
                    placeholder="Brief description (optional)"
                    value={activityForm.description}
                    onChange={(e) => setActivityForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </div>

                <Input
                  label="Personal Notes"
                  placeholder="Booking reference, ticket reminder, etc."
                  value={activityForm.notes}
                  onChange={(e) => setActivityForm((f) => ({ ...f, notes: e.target.value }))}
                />

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setFormOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" isLoading={isMutating}>
                    {editingId ? 'Save Changes' : 'Add to Day'}
                  </Button>
                </div>
              </form>
            )}

            {!activeDay ? (
              <EmptyState
                title="No itinerary days yet"
                description="Add Day 1 on the left to start building your timeline."
                className="py-12"
              />
            ) : dayItems.length === 0 ? (
              <EmptyState
                title="No activities for this day yet"
                description="Add sightseeing stops, meals, transfers, or free time."
                className="py-10"
              />
            ) : (
              <ol className="space-y-3 border-l-2 border-brand-200 pl-4 dark:border-brand-800">
                {dayItems.map((item, idx) => {
                  const statusMeta = ITINERARY_STATUS_MAP[item.status] || ITINERARY_STATUS_MAP.planned;
                  return (
                    <li
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-(--shadow-subtle) dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="brand" className="capitalize">{item.category}</Badge>
                            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                            {(item.start_time || item.end_time) && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {formatTimeShort(item.start_time) || '—'} – {formatTimeShort(item.end_time) || '—'}
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
                          {item.location && (
                            <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                              <MapPin className="h-3 w-3" aria-hidden="true" />
                              {item.location}
                            </p>
                          )}
                          {item.description && (
                            <p className="text-xs text-slate-600 dark:text-slate-300">{item.description}</p>
                          )}
                          {item.notes && (
                            <p className="text-[11px] italic text-slate-500 dark:text-slate-400">Note: {item.notes}</p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {formatCurrency(item.estimated_cost || 0, trip.primary_currency)}
                          </span>
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            {days.length > 1 && (
                              <select
                                aria-label={`Move ${item.title} to day`}
                                value={activeDay.id}
                                onChange={(e) => moveActivityToDay(tripId, item.id, e.target.value)}
                                className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                              >
                                {days.map((d) => (
                                  <option key={d.id} value={d.id}>
                                    Day {d.day_number}
                                  </option>
                                ))}
                              </select>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Duplicate ${item.title}`}
                              onClick={() => duplicateActivity(tripId, item)}
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={idx === 0}
                              aria-label={`Move ${item.title} up`}
                              onClick={() => moveActivity(tripId, activeDay.id, idx, 'up')}
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={idx === dayItems.length - 1}
                              aria-label={`Move ${item.title} down`}
                              onClick={() => moveActivity(tripId, activeDay.id, idx, 'down')}
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Edit ${item.title}`}
                              onClick={() => openEditActivity(item)}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Delete ${item.title}`}
                              onClick={() => removeActivity(tripId, item.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Unavailable Periods
              </p>
              {(trip.unavailable_periods || []).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800">
                  <span>
                    <strong>{p.label}</strong> ({p.start_time}–{p.end_time})
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${p.label}`}
                    onClick={() => removeUnavailablePeriod(tripId, p.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
              <div className="grid gap-1.5">
                <Input
                  label="Block Label"
                  placeholder="e.g. Check-in / Rest"
                  value={blockedLabel}
                  onChange={(e) => setBlockedLabel(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    label="From"
                    type="time"
                    value={blockedStart}
                    onChange={(e) => setBlockedStart(e.target.value)}
                  />
                  <Input
                    label="To"
                    type="time"
                    value={blockedEnd}
                    onChange={(e) => setBlockedEnd(e.target.value)}
                  />
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (!blockedLabel.trim()) return;
                    addUnavailablePeriod(tripId, {
                      id: `blk-${Date.now()}`,
                      day_id: activeDay?.id,
                      label: blockedLabel.trim(),
                      start_time: blockedStart,
                      end_time: blockedEnd,
                    });
                    setBlockedLabel('');
                  }}
                >
                  Add Unavailable Period
                </Button>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Select
                label="Calendar Export Timezone"
                value={exportTimezone}
                onChange={(e) => setExportTimezone(e.target.value)}
              >
                <option value="">Floating local time</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                <option value="Asia/Bangkok">Asia/Bangkok (ICT)</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                <option value="Europe/London">Europe/London</option>
                <option value="Europe/Paris">Europe/Paris</option>
                <option value="America/New_York">America/New_York</option>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
