import { validateTripConfig } from '../../cost-calculator/validators';

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

/**
 * Classifies a trip relative to today's ISO date (YYYY-MM-DD).
 */
export function getTripLifecycleStatus(trip, todayIso = new Date().toISOString().slice(0, 10)) {
  const dep = String(trip?.departure_date ?? trip?.departureDate ?? '').slice(0, 10);
  const ret = String(trip?.return_date ?? trip?.returnDate ?? '').slice(0, 10);
  if (!dep || !ret) return 'upcoming';
  if (ret < todayIso) return 'completed';
  if (dep <= todayIso && ret >= todayIso) return 'ongoing';
  return 'upcoming';
}

export function groupTripsByStatus(trips = [], todayIso = new Date().toISOString().slice(0, 10)) {
  const upcoming = [];
  const ongoing = [];
  const completed = [];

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
export function validatePlannerTrip(trip = {}) {
  return validateTripConfig(trip);
}

function toMinutes(timeStr) {
  const m = String(timeStr || '').trim().match(TIME_RE);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function validateItineraryDay(day = {}) {
  const errors = {};
  const dayNum = Number(day.dayNumber ?? day.day_number);
  if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 366) {
    errors.dayNumber = 'Day number must be a whole number between 1 and 366.';
  }
  return errors;
}

export function validateItineraryItem(item = {}) {
  const errors = {};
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
    if (toMinutes(endTime) < toMinutes(startTime)) {
      errors.endTime = 'End time cannot be earlier than start time.';
    }
  }

  const cost = Number(costRaw);
  if (costRaw !== '' && costRaw !== null && (!Number.isFinite(cost) || cost < 0)) {
    errors.estimatedCost = 'Estimated cost must be 0 or greater.';
  }

  return errors;
}

/**
 * Returns overlapping time-range warnings within a day without blocking save.
 */
export function detectTimeOverlaps(items = []) {
  const timed = items
    .map((item) => ({
      id: item.id,
      title: item.title,
      start: toMinutes(item.start_time ?? item.startTime),
      end: toMinutes(item.end_time ?? item.endTime),
    }))
    .filter((i) => i.start !== null && i.end !== null && i.end > i.start)
    .sort((a, b) => a.start - b.start);

  const overlaps = [];
  for (let i = 0; i < timed.length - 1; i += 1) {
    const cur = timed[i];
    const next = timed[i + 1];
    if (next.start < cur.end) {
      overlaps.push({ firstId: cur.id, secondId: next.id, firstTitle: cur.title, secondTitle: next.title });
    }
  }
  return overlaps;
}

export function sortItineraryItems(items = []) {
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

export function reorderItems(items = [], index, direction) {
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

export function sumItineraryEstimatedCost(items = []) {
  let total = 0;
  for (const item of items) {
    const c = Number(item.estimated_cost ?? 0);
    if (Number.isFinite(c) && c > 0) {
      total += Math.round(c * 100);
    }
  }
  return total / 100;
}

export function mapDestinationToLanguageHint(country = '') {
  const c = String(country || '').trim().toLowerCase();
  if (c.includes('japan')) return { code: 'ja', name: 'Japanese' };
  if (c.includes('spain') || c.includes('mexico') || c.includes('argentina')) return { code: 'es', name: 'Spanish' };
  if (c.includes('france')) return { code: 'fr', name: 'French' };
  if (c.includes('thailand')) return { code: 'th', name: 'Thai' };
  if (c.includes('india')) return { code: 'hi', name: 'Hindi' };
  return null;
}

export function formatTimeShort(value) {
  const s = String(value || '').trim();
  if (!s) return '';
  return s.slice(0, 5);
}
