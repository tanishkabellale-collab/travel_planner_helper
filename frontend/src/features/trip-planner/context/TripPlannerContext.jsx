import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { config } from '../../../services/config';
import {
  createItineraryDay,
  createItineraryItem,
  createTrip,
  deleteItineraryDay,
  deleteItineraryItem,
  deleteTrip,
  listItineraryDays,
  listItineraryItems,
  listSavedTrips,
  updateItineraryItem,
  updateTrip,
} from '../services/tripPlannerService';
import { reorderItems } from '../utils/tripPlannerUtils';

const TripPlannerContext = createContext(null);

function makeLocalId(prefix) {
  return `local-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function TripPlannerProvider({ children }) {
  const { session, isAuthenticated } = useAuth();
  const canPersist = Boolean(config.isSupabaseConfigured && isAuthenticated && session?.accessToken);

  const [trips, setTrips] = useState([]);
  const [daysByTrip, setDaysByTrip] = useState({});
  const [itemsByTrip, setItemsByTrip] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const clearFeedback = useCallback(() => {
    setActionError(null);
    setActionSuccess(null);
  }, []);

  const loadTrips = useCallback(async () => {
    setIsLoading(true);
    if (!canPersist) {
      setIsLoading(false);
      return;
    }
    try {
      const list = await listSavedTrips(session, { sortBy: 'date_asc' });
      setTrips(list);
    } catch (err) {
      setActionError(err.message || 'Could not load trips.');
    } finally {
      setIsLoading(false);
    }
  }, [canPersist, session]);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const loadItinerary = useCallback(
    async (tripId) => {
      if (!canPersist || !tripId || String(tripId).startsWith('local-')) return;
      try {
        const [days, items] = await Promise.all([
          listItineraryDays(session, tripId).catch(() => []),
          listItineraryItems(session, tripId).catch(() => []),
        ]);
        setDaysByTrip((prev) => ({ ...prev, [tripId]: days }));
        setItemsByTrip((prev) => ({ ...prev, [tripId]: items }));
      } catch (err) {
        setActionError(err.message || 'Could not load itinerary.');
      }
    },
    [canPersist, session]
  );

  const saveTrip = useCallback(
    async (tripInput, editId = null) => {
      clearFeedback();
      const adults = Number(tripInput.adults_count ?? 1);
      const children = Number(tripInput.children_count ?? 0);
      const normalized = {
        trip_name: String(tripInput.trip_name || '').trim(),
        origin_city: String(tripInput.origin_city || '').trim(),
        destination_country: String(tripInput.destination_country || '').trim(),
        destination_city: String(tripInput.destination_city || '').trim(),
        departure_date: tripInput.departure_date,
        return_date: tripInput.return_date,
        adults_count: adults,
        children_count: children,
        travellers_total: adults + children,
        primary_currency: String(tripInput.primary_currency || 'INR').toUpperCase(),
        target_budget: Number(tripInput.target_budget || 0),
        travel_style: tripInput.travel_style || 'standard',
        interests: Array.isArray(tripInput.interests) ? tripInput.interests : [],
        notes: String(tripInput.notes || '').trim(),
      };

      if (!canPersist) {
        if (editId) {
          const updated = { ...normalized, id: editId, updated_at: new Date().toISOString() };
          setTrips((prev) => prev.map((t) => (t.id === editId ? { ...t, ...updated } : t)));
          setActionSuccess('Updated trip in local draft mode.');
          return updated;
        }
        const created = {
          ...normalized,
          id: makeLocalId('trip'),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          cached_grand_total: null,
        };
        setTrips((prev) => [created, ...prev]);
        setActionSuccess('Created trip in local draft mode. Sign in with Supabase to save to your account.');
        return created;
      }

      setIsMutating(true);
      try {
        let saved;
        if (editId) {
          saved = await updateTrip(session, editId, normalized);
          setTrips((prev) => prev.map((t) => (t.id === editId ? { ...t, ...saved } : t)));
          setActionSuccess(`Updated "${saved.trip_name}".`);
        } else {
          const res = await createTrip(session, { trip: normalized });
          saved = res.trip;
          setTrips((prev) => [saved, ...prev]);
          setActionSuccess(`Created "${saved.trip_name}".`);
        }
        return saved;
      } catch (err) {
        setActionError(err.message || 'Could not save trip.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const removeTrip = useCallback(
    async (tripId) => {
      clearFeedback();
      if (!canPersist || String(tripId).startsWith('local-')) {
        setTrips((prev) => prev.filter((t) => t.id !== tripId));
        setActionSuccess('Trip removed from local draft.');
        return true;
      }

      setIsMutating(true);
      try {
        await deleteTrip(session, tripId);
        setTrips((prev) => prev.filter((t) => t.id !== tripId));
        setActionSuccess('Trip deleted.');
        return true;
      } catch (err) {
        setActionError(err.message || 'Could not delete trip.');
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const addDay = useCallback(
    async (tripId, dayInput) => {
      clearFeedback();
      if (!canPersist || String(tripId).startsWith('local-')) {
        const created = {
          id: makeLocalId('day'),
          trip_id: tripId,
          day_number: Number(dayInput.day_number),
          date: dayInput.date || null,
          title: String(dayInput.title || '').trim(),
          notes: String(dayInput.notes || '').trim(),
        };
        setDaysByTrip((prev) => ({
          ...prev,
          [tripId]: [...(prev[tripId] || []), created].sort((a, b) => a.day_number - b.day_number),
        }));
        setActionSuccess(`Added Day ${created.day_number}.`);
        return created;
      }

      setIsMutating(true);
      try {
        const created = await createItineraryDay(session, tripId, dayInput);
        setDaysByTrip((prev) => ({
          ...prev,
          [tripId]: [...(prev[tripId] || []), created].sort((a, b) => a.day_number - b.day_number),
        }));
        setActionSuccess(`Added Day ${created.day_number}.`);
        return created;
      } catch (err) {
        setActionError(err.message || 'Could not add itinerary day.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const removeDay = useCallback(
    async (tripId, dayId) => {
      clearFeedback();
      if (!canPersist || String(dayId).startsWith('local-')) {
        setDaysByTrip((prev) => ({
          ...prev,
          [tripId]: (prev[tripId] || []).filter((d) => d.id !== dayId),
        }));
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: (prev[tripId] || []).filter((i) => i.itinerary_day_id !== dayId),
        }));
        setActionSuccess('Itinerary day removed.');
        return;
      }

      setIsMutating(true);
      try {
        await deleteItineraryDay(session, dayId);
        setDaysByTrip((prev) => ({
          ...prev,
          [tripId]: (prev[tripId] || []).filter((d) => d.id !== dayId),
        }));
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: (prev[tripId] || []).filter((i) => i.itinerary_day_id !== dayId),
        }));
        setActionSuccess('Itinerary day deleted.');
      } catch (err) {
        setActionError(err.message || 'Could not delete itinerary day.');
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const saveActivity = useCallback(
    async (tripId, dayId, itemInput, editId = null) => {
      clearFeedback();
      const existing = itemsByTrip[tripId] || [];
      const dayItems = existing.filter((i) => i.itinerary_day_id === dayId);
      const sortOrder = editId
        ? existing.find((i) => i.id === editId)?.sort_order ?? 0
        : dayItems.length;

      const normalized = {
        itinerary_day_id: dayId,
        trip_id: tripId,
        title: String(itemInput.title).trim(),
        description: String(itemInput.description || '').trim(),
        location: String(itemInput.location || '').trim(),
        start_time: itemInput.start_time || null,
        end_time: itemInput.end_time || null,
        estimated_cost: Number(itemInput.estimated_cost || 0) || 0,
        category: itemInput.category || 'sightseeing',
        status: itemInput.status || 'planned',
        notes: String(itemInput.notes || '').trim(),
        sort_order: sortOrder,
      };

      if (!canPersist || String(tripId).startsWith('local-')) {
        const saved = { ...normalized, id: editId || makeLocalId('item') };
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: editId
            ? (prev[tripId] || []).map((i) => (i.id === editId ? saved : i))
            : [...(prev[tripId] || []), saved],
        }));
        setActionSuccess(editId ? 'Activity updated.' : 'Activity added.');
        return saved;
      }

      setIsMutating(true);
      try {
        const saved = editId
          ? await updateItineraryItem(session, editId, normalized)
          : await createItineraryItem(session, { dayId, tripId }, normalized);
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: editId
            ? (prev[tripId] || []).map((i) => (i.id === editId ? saved : i))
            : [...(prev[tripId] || []), saved],
        }));
        setActionSuccess(editId ? 'Activity updated.' : 'Activity added.');
        return saved;
      } catch (err) {
        setActionError(err.message || 'Could not save activity.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, itemsByTrip, session]
  );

  const removeActivity = useCallback(
    async (tripId, itemId) => {
      clearFeedback();
      if (!canPersist || String(itemId).startsWith('local-')) {
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: (prev[tripId] || []).filter((i) => i.id !== itemId),
        }));
        setActionSuccess('Activity removed.');
        return;
      }

      setIsMutating(true);
      try {
        await deleteItineraryItem(session, itemId);
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: (prev[tripId] || []).filter((i) => i.id !== itemId),
        }));
        setActionSuccess('Activity deleted.');
      } catch (err) {
        setActionError(err.message || 'Could not delete activity.');
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const moveActivity = useCallback(
    async (tripId, dayId, index, direction) => {
      const allItems = itemsByTrip[tripId] || [];
      const dayItems = allItems.filter((i) => i.itinerary_day_id === dayId);
      const otherItems = allItems.filter((i) => i.itinerary_day_id !== dayId);
      const reordered = reorderItems(dayItems, index, direction);

      setItemsByTrip((prev) => ({
        ...prev,
        [tripId]: [...otherItems, ...reordered],
      }));

      if (canPersist && !String(tripId).startsWith('local-')) {
        await Promise.all(
          reordered.map((item) =>
            updateItineraryItem(session, item.id, { sort_order: item.sort_order }).catch(() => null)
          )
        );
      }
    },
    [canPersist, itemsByTrip, session]
  );

  const value = useMemo(
    () => ({
      trips,
      daysByTrip,
      itemsByTrip,
      canPersist,
      isAuthenticated,
      isSupabaseConfigured: config.isSupabaseConfigured,
      isLoading,
      isMutating,
      actionError,
      actionSuccess,
      clearFeedback,
      reloadTrips: loadTrips,
      loadItinerary,
      saveTrip,
      removeTrip,
      addDay,
      removeDay,
      saveActivity,
      removeActivity,
      moveActivity,
    }),
    [
      trips,
      daysByTrip,
      itemsByTrip,
      canPersist,
      isAuthenticated,
      isLoading,
      isMutating,
      actionError,
      actionSuccess,
      clearFeedback,
      loadTrips,
      loadItinerary,
      saveTrip,
      removeTrip,
      addDay,
      removeDay,
      saveActivity,
      removeActivity,
      moveActivity,
    ]
  );

  return (
    <TripPlannerContext.Provider value={value}>
      {children}
    </TripPlannerContext.Provider>
  );
}

export function useTripPlanner() {
  const ctx = useContext(TripPlannerContext);
  if (!ctx) {
    throw new Error('useTripPlanner must be used within a TripPlannerProvider.');
  }
  return ctx;
}
