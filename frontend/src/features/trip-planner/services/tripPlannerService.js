/**
 * Feature 10 persistence service.
 * Reuses Feature 7's `supabaseRestRequest`, `ValidationError`, `listSavedTrips`,
 * `getTripBundle`, `createTrip`, `updateTrip`, and `deleteTrip` directly —
 * zero duplicate trip/budget tables or REST clients.
 */
import {
  createTrip,
  deleteTrip,
  getTripBundle,
  listSavedTrips,
  updateTrip,
} from '../../cost-calculator/services/costCalculatorService';
import {
  ValidationError,
  supabaseRestRequest,
} from '../../cost-calculator/services/supabaseRest';
import { validateItineraryDay, validateItineraryItem } from '../utils/tripPlannerUtils';

export { createTrip, deleteTrip, getTripBundle, listSavedTrips, updateTrip };

export async function listItineraryDays(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_itinerary_days', {
    method: 'GET',
    query: {
      select: '*',
      trip_id: `eq.${tripId}`,
      order: 'day_number.asc',
    },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createItineraryDay(session, tripId, day, { runtimeConfig } = {}) {
  const errors = validateItineraryDay(day);
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(Object.values(errors)[0], errors);
  }
  const rows = await supabaseRestRequest('trip_itinerary_days', {
    method: 'POST',
    body: {
      trip_id: tripId,
      user_id: session?.user?.id,
      day_number: Number(day.dayNumber ?? day.day_number),
      date: day.date || null,
      title: String(day.title || '').trim(),
      notes: String(day.notes || '').trim(),
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deleteItineraryDay(session, dayId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_itinerary_days', {
    method: 'DELETE',
    query: { id: `eq.${dayId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}

export async function listItineraryItems(session, tripId, { runtimeConfig } = {}) {
  const rows = await supabaseRestRequest('trip_itinerary_items', {
    method: 'GET',
    query: {
      select: '*',
      trip_id: `eq.${tripId}`,
      order: 'sort_order.asc,start_time.asc.nullslast',
    },
    session,
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows : [];
}

export async function createItineraryItem(session, { dayId, tripId }, item, { runtimeConfig } = {}) {
  const errors = validateItineraryItem(item);
  if (Object.keys(errors).length > 0) {
    throw new ValidationError(Object.values(errors)[0], errors);
  }

  const rows = await supabaseRestRequest('trip_itinerary_items', {
    method: 'POST',
    body: {
      itinerary_day_id: dayId,
      trip_id: tripId,
      user_id: session?.user?.id,
      title: String(item.title).trim(),
      description: String(item.description || '').trim(),
      location: String(item.location || '').trim(),
      start_time: item.startTime || item.start_time || null,
      end_time: item.endTime || item.end_time || null,
      estimated_cost: Number(item.estimatedCost ?? item.estimated_cost ?? 0) || 0,
      category: item.category || 'sightseeing',
      status: item.status || 'planned',
      notes: String(item.notes || '').trim(),
      sort_order: Number(item.sortOrder ?? item.sort_order ?? 0) || 0,
    },
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function updateItineraryItem(session, itemId, patch, { runtimeConfig } = {}) {
  if (patch.title !== undefined || patch.start_time !== undefined || patch.end_time !== undefined) {
    const errors = validateItineraryItem({
      title: patch.title ?? 'Valid placeholder',
      start_time: patch.start_time ?? patch.startTime,
      end_time: patch.end_time ?? patch.endTime,
      estimated_cost: patch.estimated_cost ?? patch.estimatedCost ?? 0,
    });
    if (Object.keys(errors).length > 0) {
      throw new ValidationError(Object.values(errors)[0], errors);
    }
  }

  const body = {};
  const allowed = [
    'title',
    'description',
    'location',
    'start_time',
    'end_time',
    'estimated_cost',
    'category',
    'status',
    'notes',
    'sort_order',
  ];
  for (const key of allowed) {
    if (patch[key] !== undefined) {
      body[key] = patch[key];
    }
  }

  const rows = await supabaseRestRequest('trip_itinerary_items', {
    method: 'PATCH',
    query: { id: `eq.${itemId}` },
    body,
    session,
    prefer: 'return=representation',
    runtimeConfig,
  });
  return Array.isArray(rows) ? rows[0] : rows;
}

export async function deleteItineraryItem(session, itemId, { runtimeConfig } = {}) {
  await supabaseRestRequest('trip_itinerary_items', {
    method: 'DELETE',
    query: { id: `eq.${itemId}` },
    session,
    prefer: 'return=minimal',
    runtimeConfig,
  });
}
