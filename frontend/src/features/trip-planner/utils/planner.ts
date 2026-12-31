import { calculateTripCosts } from '../../cost-calculator/calculationEngine';
import { validateTripConfig } from '../../cost-calculator/validators';

interface CostEngineWarning {
  level: string;
  code: string;
  message: string;
}

interface CostEngineCurrencyError {
  item: string;
  currency: string;
  code: string;
  message: string;
}

interface CostEngineResult {
  ok: boolean;
  primaryCurrency: string;
  targetBudget: number;
  grandTotal: number;
  actualTotal: number | null;
  remainingBudget: number;
  budgetUtilizationPct: number;
  dailyAverage: number;
  tripDays: number;
  categoryBreakdown: BudgetCategoryItem[];
  warnings: CostEngineWarning[];
  validation: {
    tripErrors: Record<string, string>;
    settingsErrors: Record<string, string>;
    itemErrors: Array<Record<string, unknown>>;
    currencyErrors: CostEngineCurrencyError[];
  };
  usesDemoRates: boolean;
}

type CalculateTripCostsFn = (input: {
  trip?: TripRecord;
  transports?: ReadonlyArray<TripTransportRecord>;
  accommodations?: ReadonlyArray<TripAccommodationRecord>;
  expenses?: ReadonlyArray<TripExpenseRecord>;
  currencySettings?: TripBudgetSettingsRecord | Record<string, unknown>;
  rates?: ReadonlyArray<Record<string, unknown>> | Record<string, unknown>;
}) => CostEngineResult;

// Feature #7 calculationEngine.js is untyped JS; type-check boundary cleanly here without modifying Feature #7.
const runFeature7CostEngine: CalculateTripCostsFn = calculateTripCosts as CalculateTripCostsFn;

export type TripLifecycleStatus = 'upcoming' | 'ongoing' | 'completed';

export type TravelStyle =
  | 'budget'
  | 'standard'
  | 'premium'
  | 'luxury'
  | 'adventure'
  | 'family'
  | 'relaxation'
  | 'cultural'
  | 'business'
  | 'backpacking';

export type ActivityPriority = 'must_visit' | 'optional' | 'alternative' | 'visited';

export type BookingStatus = 'not_needed' | 'not_booked' | 'pending' | 'booked' | 'cancelled';

export type TripPace = 'relaxed' | 'balanced' | 'packed';

export interface TripPreferences {
  preferred_transport?: string;
  accommodation_preference?: string;
  pace?: TripPace;
}

export interface SavedAttraction {
  id: string;
  name: string;
  location?: string;
  category: ItineraryCategory;
  priority: ActivityPriority;
  estimated_duration_min?: number;
  estimated_cost?: number;
  tags?: string[];
  notes?: string;
}

export interface UnavailablePeriod {
  id: string;
  day_id?: string;
  label: string;
  start_time: string;
  end_time: string;
}

export interface PlanningTip {
  id: string;
  category: 'pacing' | 'budget' | 'transport' | 'accommodation' | 'interests';
  title: string;
  detail: string;
}

export type TravelInterest =
  | 'adventure'
  | 'culture'
  | 'food'
  | 'shopping'
  | 'nature'
  | 'relaxation'
  | 'sightseeing';

export type ItineraryCategory =
  | 'sightseeing'
  | 'food'
  | 'transport'
  | 'accommodation'
  | 'shopping'
  | 'adventure'
  | 'other';

export type ItineraryStatus = 'planned' | 'in_progress' | 'completed' | 'skipped';

export interface LanguageHint {
  code: string;
  name: string;
}

export interface TripTravellerRecord {
  id?: string;
  trip_id?: string;
  user_id?: string;
  label: string;
  traveller_type: 'adult' | 'child';
  age_group?: string;
  notes?: string;
}

export interface TripBudgetSettingsRecord {
  id?: string;
  trip_id?: string;
  base_currency?: string;
  target_currency?: string;
  exchange_rate?: number;
  rate_source?: string;
  conversion_fee_pct?: number;
  currency_spread_pct?: number;
  contingency_pct?: number;
  warn_threshold_75?: boolean;
  warn_threshold_90?: boolean;
}

export interface TripTransportRecord {
  id?: string;
  trip_id?: string;
  transport_mode: string;
  provider: string;
  base_price: number;
  taxes?: number;
  additional_charges?: number;
  passengers?: number;
  pricing_scope?: 'per_person' | 'group';
  actual_amount?: number | null;
  currency?: string;
  is_estimate?: boolean;
}

export interface TripAccommodationRecord {
  id?: string;
  trip_id?: string;
  property_name: string;
  check_in_date: string;
  check_out_date: string;
  rooms?: number;
  price_per_night: number;
  cleaning_fee?: number;
  taxes?: number;
  service_charges?: number;
  actual_amount?: number | null;
  currency?: string;
  is_estimate?: boolean;
}

export interface TripExpenseRecord {
  id?: string;
  trip_id?: string;
  section?: string;
  category: string;
  title: string;
  expense_date?: string | null;
  unit_amount: number;
  quantity?: number;
  charge_type?: 'fixed' | 'percentage';
  billing_cycle?: 'one_time' | 'per_day';
  pricing_scope?: 'per_person' | 'group';
  taxes?: number;
  fees?: number;
  actual_amount?: number | null;
  currency?: string;
  is_estimate?: boolean;
  notes?: string;
}

export interface TripRecord {
  id: string;
  user_id?: string;
  trip_name: string;
  origin_city?: string;
  destination_country: string;
  destination_city?: string;
  departure_date: string;
  return_date: string;
  travellers_total: number;
  adults_count: number;
  children_count: number;
  primary_currency: string;
  target_budget: number;
  travel_style: TravelStyle;
  interests?: TravelInterest[];
  notes?: string;
  preferences?: TripPreferences;
  saved_attractions?: SavedAttraction[];
  unavailable_periods?: UnavailablePeriod[];
  cached_grand_total?: number | null;
  totals_computed_at?: string | null;
  created_at?: string;
  updated_at?: string;
  /** Client-only draft sync metadata (stripped before sending to Supabase). */
  _syncState?: 'synced' | 'local_draft' | 'dirty' | 'conflict';
  _baseUpdatedAt?: string | null;
  _clientFingerprint?: string;
}

export interface TripInput {
  trip_name?: string;
  origin_city?: string;
  destination_country?: string;
  destination_city?: string;
  departure_date?: string;
  return_date?: string;
  adults_count?: number;
  children_count?: number;
  travellers_total?: number;
  primary_currency?: string;
  target_budget?: number;
  travel_style?: TravelStyle;
  interests?: TravelInterest[];
  notes?: string;
}

export interface TripBundle {
  trip: TripRecord;
  travellers: TripTravellerRecord[];
  budgetSettings: TripBudgetSettingsRecord | null;
  transports: TripTransportRecord[];
  accommodations: TripAccommodationRecord[];
  expenses: TripExpenseRecord[];
}

export interface ItineraryDay {
  id: string;
  trip_id: string;
  user_id?: string;
  day_number: number;
  date?: string | null;
  title?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ItineraryDayInput {
  day_number?: number;
  dayNumber?: number;
  date?: string | null;
  title?: string;
  notes?: string;
}

export interface ItineraryItem {
  id: string;
  itinerary_day_id: string;
  trip_id: string;
  user_id?: string;
  title: string;
  description?: string;
  location?: string;
  start_time?: string | null;
  end_time?: string | null;
  estimated_cost?: number;
  category: ItineraryCategory;
  status: ItineraryStatus;
  notes?: string;
  sort_order?: number;
  priority?: ActivityPriority;
  booking_status?: BookingStatus;
  duration_minutes?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface ItineraryItemInput {
  title?: string;
  description?: string;
  location?: string;
  start_time?: string | null;
  startTime?: string | null;
  end_time?: string | null;
  endTime?: string | null;
  estimated_cost?: number | string | null;
  estimatedCost?: number | string | null;
  category?: ItineraryCategory;
  status?: ItineraryStatus;
  notes?: string;
  sort_order?: number;
  sortOrder?: number;
}

export interface ValidationErrors {
  [field: string]: string;
}

export interface GroupedTrips {
  upcoming: TripRecord[];
  ongoing: TripRecord[];
  completed: TripRecord[];
  nextUpcoming: TripRecord | null;
}

export interface TimeOverlap {
  firstId: string;
  secondId: string;
  firstTitle: string;
  secondTitle: string;
}

export interface ItineraryWarning {
  code:
    | 'DAY_OUTSIDE_TRIP_DATES'
    | 'MISSING_DAY_DATE'
    | 'INVALID_TIME_RANGE'
    | 'TIME_OVERLAP'
    | 'SHORT_TRAVEL_GAP'
    | 'MISSING_DURATION'
    | 'UNAVAILABLE_PERIOD_CONFLICT'
    | 'EXCESSIVE_ACTIVITIES'
    | 'UNREALISTIC_SCHEDULE'
    | 'DAILY_BUDGET_EXCEEDED'
    | 'MISSING_LOCATION';
  severity: 'info' | 'warning' | 'error';
  dayId?: string;
  dayNumber?: number;
  itemId?: string;
  message: string;
}

export interface BudgetCategoryItem {
  key: string;
  label: string;
  amount: number;
  sharePct: number;
}

export interface PlannerBudgetSummary {
  ok: boolean;
  currency: string;
  targetBudget: number;
  estimatedTotal: number;
  confirmedTotal: number | null;
  plannedActivityCost: number;
  remainingBudget: number;
  utilizationPct: number;
  dailyAverage: number;
  tripDays: number;
  categoryBreakdown: BudgetCategoryItem[];
  warnings: Array<{ level: string; code: string; message: string }>;
  currencyErrors: Array<{ item: string; currency: string; code: string; message: string }>;
  usesDemoRates: boolean;
  hasLinkedBundle: boolean;
}

export interface SyncConflict {
  tripId: string;
  tripName: string;
  localTrip: TripRecord;
  serverTrip: TripRecord;
  detectedAt: string;
}

export interface PersistenceErrorInfo {
  code: string;
  message: string;
  status?: number;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: PersistenceErrorInfo;
}

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RECOMMENDED_ACTIVITIES_PER_DAY = 8;
const MAX_REALISTIC_SCHEDULE_MINUTES = 12 * 60;

export function getTripLifecycleStatus(
  trip: Pick<TripRecord, 'departure_date' | 'return_date'> & {
    departureDate?: string;
    returnDate?: string;
  },
  todayIso: string = new Date().toISOString().slice(0, 10)
): TripLifecycleStatus {
  const dep = String(trip?.departure_date ?? trip?.departureDate ?? '').slice(0, 10);
  const ret = String(trip?.return_date ?? trip?.returnDate ?? '').slice(0, 10);
  if (!dep || !ret) return 'upcoming';
  if (ret < todayIso) return 'completed';
  if (dep <= todayIso && ret >= todayIso) return 'ongoing';
  return 'upcoming';
}

export function groupTripsByStatus(
  trips: TripRecord[] = [],
  todayIso: string = new Date().toISOString().slice(0, 10)
): GroupedTrips {
  const upcoming: TripRecord[] = [];
  const ongoing: TripRecord[] = [];
  const completed: TripRecord[] = [];

  for (const trip of trips) {
    const status = getTripLifecycleStatus(trip, todayIso);
    if (status === 'ongoing') ongoing.push(trip);
    else if (status === 'completed') completed.push(trip);
    else upcoming.push(trip);
  }

  upcoming.sort((a, b) => String(a.departure_date).localeCompare(String(b.departure_date)));
  ongoing.sort((a, b) => String(a.return_date).localeCompare(String(b.return_date)));
  completed.sort((a, b) => String(b.return_date).localeCompare(String(a.return_date)));

  return {
    upcoming,
    ongoing,
    completed,
    nextUpcoming: upcoming[0] || ongoing[0] || null,
  };
}

/**
 * Reuses Feature 7's `validateTripConfig` so trip rules stay consistent across modules.
 */
export function validatePlannerTrip(trip: TripInput = {}): ValidationErrors {
  return validateTripConfig(trip) as ValidationErrors;
}

export function toMinutes(timeStr: string | null | undefined): number | null {
  const m = String(timeStr || '').trim().match(TIME_RE);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function validateItineraryDay(day: ItineraryDayInput = {}): ValidationErrors {
  const errors: ValidationErrors = {};
  const dayNum = Number(day.dayNumber ?? day.day_number);
  if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 366) {
    errors.dayNumber = 'Day number must be a whole number between 1 and 366.';
  }
  if (day.date && !ISO_DATE_RE.test(String(day.date).trim())) {
    errors.date = 'Day date must be in YYYY-MM-DD format.';
  }
  return errors;
}

export function validateItineraryItem(item: ItineraryItemInput = {}): ValidationErrors {
  const errors: ValidationErrors = {};
  const title = String(item.title || '').trim();
  const startTime = String(item.startTime ?? item.start_time ?? '').trim();
  const endTime = String(item.endTime ?? item.end_time ?? '').trim();
  const costRaw = item.estimatedCost ?? item.estimated_cost ?? 0;

  if (!title) {
    errors.title = 'Activity title is required.';
  } else if (title.length > 160) {
    errors.title = 'Title must be 160 characters or fewer.';
  }

  if (startTime && !TIME_RE.test(startTime)) {
    errors.startTime = 'Enter a valid start time (HH:MM).';
  }
  if (endTime && !TIME_RE.test(endTime)) {
    errors.endTime = 'Enter a valid end time (HH:MM).';
  }

  if (startTime && endTime && TIME_RE.test(startTime) && TIME_RE.test(endTime)) {
    const startMin = toMinutes(startTime);
    const endMin = toMinutes(endTime);
    if (startMin !== null && endMin !== null && endMin < startMin) {
      errors.endTime = 'End time cannot be earlier than start time.';
    }
  }

  if (costRaw !== '' && costRaw !== null && costRaw !== undefined) {
    const cost = Number(costRaw);
    if (!Number.isFinite(cost) || cost < 0) {
      errors.estimatedCost = 'Estimated cost must be 0 or greater.';
    }
  }

  return errors;
}

/**
 * Detects overlapping time-range pairs within a day.
 */
export function detectTimeOverlaps(items: ItineraryItem[] = []): TimeOverlap[] {
  const timed = items
    .map((item) => ({
      id: item.id,
      title: item.title,
      start: toMinutes(item.start_time),
      end: toMinutes(item.end_time),
    }))
    .filter((i): i is { id: string; title: string; start: number; end: number } => (
      i.start !== null && i.end !== null && i.end > i.start
    ))
    .sort((a, b) => a.start - b.start);

  const overlaps: TimeOverlap[] = [];
  for (let i = 0; i < timed.length - 1; i += 1) {
    const cur = timed[i];
    const next = timed[i + 1];
    if (next.start < cur.end) {
      overlaps.push({
        firstId: cur.id,
        secondId: next.id,
        firstTitle: cur.title,
        secondTitle: next.title,
      });
    }
  }
  return overlaps;
}

export function sortItineraryItems(items: ItineraryItem[] = []): ItineraryItem[] {
  return [...items].sort((a, b) => {
    const orderDiff = Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    const tA = toMinutes(a.start_time);
    const tB = toMinutes(b.start_time);
    if (tA !== null && tB !== null) return tA - tB;
    if (tA !== null) return -1;
    if (tB !== null) return 1;
    return String(a.title || '').localeCompare(String(b.title || ''));
  });
}

export function reorderItems(
  items: ItineraryItem[] = [],
  index: number,
  direction: 'up' | 'down'
): ItineraryItem[] {
  const sorted = sortItineraryItems(items);
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= sorted.length || target < 0 || target >= sorted.length) {
    return sorted;
  }
  const next = [...sorted];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return next.map((item, idx) => ({ ...item, sort_order: idx }));
}

export function sumItineraryEstimatedCost(items: ItineraryItem[] = []): number {
  let totalCents = 0;
  for (const item of items) {
    const c = Number(item.estimated_cost ?? 0);
    if (Number.isFinite(c) && c > 0) {
      totalCents += Math.round(c * 100);
    }
  }
  return totalCents / 100;
}

export function getTripDayCount(trip: Pick<TripRecord, 'departure_date' | 'return_date'>): number {
  const dep = Date.parse(`${trip.departure_date}T00:00:00Z`);
  const ret = Date.parse(`${trip.return_date}T00:00:00Z`);
  if (!Number.isFinite(dep) || !Number.isFinite(ret) || ret < dep) return 1;
  return Math.floor((ret - dep) / 86_400_000) + 1;
}

export function getActivityDurationMinutes(
  item: Pick<ItineraryItem, 'start_time' | 'end_time' | 'duration_minutes'>
): number | null {
  if (typeof item.duration_minutes === 'number' && Number.isFinite(item.duration_minutes) && item.duration_minutes > 0) {
    return item.duration_minutes;
  }
  const start = toMinutes(item.start_time);
  const end = toMinutes(item.end_time);
  if (start !== null && end !== null && end >= start) {
    return end - start;
  }
  return null;
}

/**
 * Rule-based itinerary validation across a trip's days and activities.
 * Transparent deterministic checks — not AI.
 */
export function validateItinerarySchedule(
  trip: Pick<TripRecord, 'departure_date' | 'return_date' | 'target_budget' | 'primary_currency'>,
  days: ItineraryDay[] = [],
  items: ItineraryItem[] = [],
  options: { unavailablePeriods?: UnavailablePeriod[]; minTravelGapMinutes?: number } = {}
): ItineraryWarning[] {
  const warnings: ItineraryWarning[] = [];
  const dep = String(trip.departure_date || '').slice(0, 10);
  const ret = String(trip.return_date || '').slice(0, 10);
  const tripDays = getTripDayCount(trip);
  const dailyBudgetShare =
    Number(trip.target_budget) > 0 ? Number(trip.target_budget) / tripDays : null;
  const minGap = options.minTravelGapMinutes ?? 15;
  const unavailablePeriods = options.unavailablePeriods || [];

  for (const day of days) {
    const dayDate = day.date ? String(day.date).slice(0, 10) : '';
    const dayItems = sortItineraryItems(items.filter((i) => i.itinerary_day_id === day.id));
    const dayUnavailable = unavailablePeriods.filter((p) => !p.day_id || p.day_id === day.id);

    if (!dayDate) {
      warnings.push({
        code: 'MISSING_DAY_DATE',
        severity: 'info',
        dayId: day.id,
        dayNumber: day.day_number,
        message: `Day ${day.day_number} has no calendar date assigned (needed for ICS timed export).`,
      });
    } else if (dep && ret && (dayDate < dep || dayDate > ret)) {
      warnings.push({
        code: 'DAY_OUTSIDE_TRIP_DATES',
        severity: 'error',
        dayId: day.id,
        dayNumber: day.day_number,
        message: `Day ${day.day_number} (${dayDate}) is scheduled outside your trip dates (${dep} to ${ret}).`,
      });
    }

    if (dayItems.length > MAX_RECOMMENDED_ACTIVITIES_PER_DAY) {
      warnings.push({
        code: 'EXCESSIVE_ACTIVITIES',
        severity: 'warning',
        dayId: day.id,
        dayNumber: day.day_number,
        message: `Day ${day.day_number} contains ${dayItems.length} activities (consider splitting to stay under ${MAX_RECOMMENDED_ACTIVITIES_PER_DAY}).`,
      });
    }

    let totalScheduledMinutes = 0;
    let earliestStart: number | null = null;
    let latestEnd: number | null = null;

    for (const item of dayItems) {
      const start = toMinutes(item.start_time);
      const end = toMinutes(item.end_time);

      if (start !== null && end !== null) {
        if (end < start) {
          warnings.push({
            code: 'INVALID_TIME_RANGE',
            severity: 'error',
            dayId: day.id,
            dayNumber: day.day_number,
            itemId: item.id,
            message: `"${item.title}" on Day ${day.day_number} has an end time earlier than its start time.`,
          });
        } else {
          totalScheduledMinutes += end - start;
          if (earliestStart === null || start < earliestStart) earliestStart = start;
          if (latestEnd === null || end > latestEnd) latestEnd = end;
        }
      } else if (!item.duration_minutes) {
        warnings.push({
          code: 'MISSING_DURATION',
          severity: 'info',
          dayId: day.id,
          dayNumber: day.day_number,
          itemId: item.id,
          message: `"${item.title}" on Day ${day.day_number} is missing a duration or end time.`,
        });
      }

      if (!String(item.location || '').trim()) {
        warnings.push({
          code: 'MISSING_LOCATION',
          severity: 'info',
          dayId: day.id,
          dayNumber: day.day_number,
          itemId: item.id,
          message: `"${item.title}" on Day ${day.day_number} is missing a location.`,
        });
      }

      if (start !== null && end !== null && end > start) {
        for (const blocked of dayUnavailable) {
          const bStart = toMinutes(blocked.start_time);
          const bEnd = toMinutes(blocked.end_time);
          if (bStart !== null && bEnd !== null && start < bEnd && end > bStart) {
            warnings.push({
              code: 'UNAVAILABLE_PERIOD_CONFLICT',
              severity: 'warning',
              dayId: day.id,
              dayNumber: day.day_number,
              itemId: item.id,
              message: `"${item.title}" conflicts with unavailable period "${blocked.label}" (${blocked.start_time}–${blocked.end_time}).`,
            });
          }
        }
      }
    }

    // Check short travel gaps between consecutive timed items at different locations
    const timedItems = dayItems
      .map((item) => ({
        item,
        start: toMinutes(item.start_time),
        end: toMinutes(item.end_time),
      }))
      .filter((x): x is { item: ItineraryItem; start: number; end: number } => (
        x.start !== null && x.end !== null && x.end >= x.start
      ))
      .sort((a, b) => a.start - b.start);

    for (let i = 0; i < timedItems.length - 1; i += 1) {
      const cur = timedItems[i];
      const next = timedItems[i + 1];
      const gap = next.start - cur.end;
      const locA = String(cur.item.location || '').trim().toLowerCase();
      const locB = String(next.item.location || '').trim().toLowerCase();
      if (gap >= 0 && gap < minGap && locA && locB && locA !== locB) {
        warnings.push({
          code: 'SHORT_TRAVEL_GAP',
          severity: 'warning',
          dayId: day.id,
          dayNumber: day.day_number,
          itemId: next.item.id,
          message: `Only ${gap} min between "${cur.item.title}" (${cur.item.location}) and "${next.item.title}" (${next.item.location}). Allow extra transit buffer.`,
        });
      }
    }

    const overlaps = detectTimeOverlaps(dayItems);
    for (const ov of overlaps) {
      warnings.push({
        code: 'TIME_OVERLAP',
        severity: 'warning',
        dayId: day.id,
        dayNumber: day.day_number,
        message: `Two activities overlap on Day ${day.day_number}: "${ov.firstTitle}" and "${ov.secondTitle}".`,
      });
    }

    const spanMinutes =
      earliestStart !== null && latestEnd !== null ? latestEnd - earliestStart : 0;
    if (
      totalScheduledMinutes > MAX_REALISTIC_SCHEDULE_MINUTES ||
      spanMinutes > 14 * 60
    ) {
      warnings.push({
        code: 'UNREALISTIC_SCHEDULE',
        severity: 'warning',
        dayId: day.id,
        dayNumber: day.day_number,
        message: `Day ${day.day_number} has over 12 hours of scheduled activities or a 14+ hour span.`,
      });
    }

    if (dailyBudgetShare !== null) {
      const daySpend = sumItineraryEstimatedCost(dayItems);
      if (daySpend > dailyBudgetShare) {
        warnings.push({
          code: 'DAILY_BUDGET_EXCEEDED',
          severity: 'warning',
          dayId: day.id,
          dayNumber: day.day_number,
          message: `Day ${day.day_number} planned spending (${daySpend.toFixed(2)} ${trip.primary_currency}) exceeds the average daily budget (${dailyBudgetShare.toFixed(2)} ${trip.primary_currency}).`,
        });
      }
    }
  }

  return warnings;
}

/**
 * Transparent rule-based trip planning assistant tips (NOT AI-generated).
 */
export function generateRuleBasedPlanTips(trip: TripRecord): PlanningTip[] {
  const tips: PlanningTip[] = [];
  const days = getTripDayCount(trip);
  const pace = trip.preferences?.pace || 'balanced';

  const maxPerDay = pace === 'relaxed' ? 3 : pace === 'packed' ? 6 : 4;
  tips.push({
    id: 'tip-pacing',
    category: 'pacing',
    title: `Suggested daily load (${pace} pace)`,
    detail: `For a ${days}-day ${trip.travel_style || 'standard'} trip, target around ${maxPerDay} core activities per day with buffer time for meals and local transit.`,
  });

  if (Number(trip.target_budget) > 0) {
    const dailyBudget = Number(trip.target_budget) / days;
    tips.push({
      id: 'tip-budget',
      category: 'budget',
      title: 'Daily budget target',
      detail: `Your target budget averages ${dailyBudget.toFixed(0)} ${trip.primary_currency}/day across ${trip.travellers_total} traveller(s). Keep 10–15% reserved for contingencies in Feature #7.`,
    });
  } else {
    tips.push({
      id: 'tip-budget-missing',
      category: 'budget',
      title: 'Set a target budget',
      detail: 'Add a target budget in Trip Edit to enable automatic daily spending alerts and utilization bars.',
    });
  }

  if (trip.preferences?.preferred_transport) {
    tips.push({
      id: 'tip-transport',
      category: 'transport',
      title: 'Transport check',
      detail: `Preferred mode: ${trip.preferences.preferred_transport}. Use Feature #8 Transport Fare Estimator to check baseline local rates before booking.`,
    });
  }

  if (trip.preferences?.accommodation_preference) {
    tips.push({
      id: 'tip-stay',
      category: 'accommodation',
      title: 'Stay preference',
      detail: `Accommodation preference: ${trip.preferences.accommodation_preference}. Add exact check-in/out stays in the True Cost Calculator to catch cleaning and tax fees.`,
    });
  }

  if (trip.interests && trip.interests.length > 0) {
    tips.push({
      id: 'tip-interests',
      category: 'interests',
      title: 'Prioritize saved attractions',
      detail: `Tag ${trip.interests.join(', ')} stops as "Must visit" in Destination Intelligence so you can slot them into early itinerary days first.`,
    });
  }

  return tips;
}

/**
 * Reuses Feature #7's `calculateTripCosts` engine directly — zero duplicate budget math.
 */
export function computePlannerBudgetSummary(
  trip: TripRecord,
  itineraryItems: ItineraryItem[] = [],
  bundle: Partial<TripBundle> | null = null,
  rates: ReadonlyArray<Record<string, unknown>> | Record<string, unknown> = []
): PlannerBudgetSummary {
  const plannedActivityCost = sumItineraryEstimatedCost(itineraryItems);
  const currency = String(trip.primary_currency || 'INR').toUpperCase();
  const targetBudget = Number(trip.target_budget || 0);
  const tripDays = getTripDayCount(trip);

  if (bundle && (bundle.transports?.length || bundle.accommodations?.length || bundle.expenses?.length)) {
    const calc = runFeature7CostEngine({
      trip,
      transports: bundle.transports || [],
      accommodations: bundle.accommodations || [],
      expenses: bundle.expenses || [],
      currencySettings: bundle.budgetSettings || {},
      rates,
    });

    return {
      ok: calc.ok,
      currency: calc.primaryCurrency,
      targetBudget: calc.targetBudget,
      estimatedTotal: calc.grandTotal,
      confirmedTotal: calc.actualTotal,
      plannedActivityCost,
      remainingBudget: calc.remainingBudget,
      utilizationPct: calc.budgetUtilizationPct,
      dailyAverage: calc.dailyAverage,
      tripDays: calc.tripDays,
      categoryBreakdown: calc.categoryBreakdown,
      warnings: calc.warnings,
      currencyErrors: calc.validation.currencyErrors,
      usesDemoRates: calc.usesDemoRates,
      hasLinkedBundle: true,
    };
  }

  const remainingBudget = Number((targetBudget - plannedActivityCost).toFixed(2));
  const utilizationPct =
    targetBudget > 0 ? Math.round((plannedActivityCost / targetBudget) * 10_000) / 100 : 0;
  const warnings: Array<{ level: string; code: string; message: string }> = [];
  if (targetBudget > 0 && plannedActivityCost > targetBudget) {
    warnings.push({
      level: 'danger',
      code: 'BUDGET_EXCEEDED',
      message: 'Your planned itinerary expenses exceed the available target budget.',
    });
  } else if (targetBudget > 0 && utilizationPct > 90) {
    warnings.push({
      level: 'warning',
      code: 'BUDGET_OVER_90',
      message: `Planned itinerary spending uses ${utilizationPct.toFixed(1)}% of your target budget.`,
    });
  }

  return {
    ok: true,
    currency,
    targetBudget,
    estimatedTotal: plannedActivityCost,
    confirmedTotal: null,
    plannedActivityCost,
    remainingBudget,
    utilizationPct,
    dailyAverage: Number((plannedActivityCost / tripDays).toFixed(2)),
    tripDays,
    categoryBreakdown: [],
    warnings,
    currencyErrors: [],
    usesDemoRates: false,
    hasLinkedBundle: false,
  };
}

/**
 * Deterministic fingerprint to prevent duplicate trip creation during retries.
 */
export function buildTripFingerprint(trip: TripInput): string {
  return [
    String(trip.trip_name || '').trim().toLowerCase(),
    String(trip.destination_country || '').trim().toLowerCase(),
    String(trip.destination_city || '').trim().toLowerCase(),
    String(trip.departure_date || '').trim(),
    String(trip.return_date || '').trim(),
    Number(trip.adults_count ?? 1),
    Number(trip.children_count ?? 0),
  ].join('|');
}

/**
 * Maps destination country name to a suggested Phrasebook language code & label.
 * Returns `{ code, name } | null` (NOT a string).
 */
export function mapDestinationToLanguageHint(country: string = ''): LanguageHint | null {
  const c = String(country || '').trim().toLowerCase();
  if (c.includes('japan')) return { code: 'ja', name: 'Japanese' };
  if (c.includes('spain') || c.includes('mexico') || c.includes('argentina')) {
    return { code: 'es', name: 'Spanish' };
  }
  if (c.includes('france')) return { code: 'fr', name: 'French' };
  if (c.includes('thailand')) return { code: 'th', name: 'Thai' };
  if (c.includes('india')) return { code: 'hi', name: 'Hindi' };
  return null;
}

export function formatTimeShort(value: string | null | undefined): string {
  const s = String(value || '').trim();
  if (!s) return '';
  return s.slice(0, 5);
}
