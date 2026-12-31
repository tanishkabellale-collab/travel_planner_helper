import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { config } from '../../../services/config';
import {
  addTripTraveller,
  appendActivityHistory,
  createChecklistItem,
  createItineraryDay,
  createItineraryItem,
  createSharedNote,
  createTripBooking,
  createTripIdempotent,
  createTripInvitation,
  deleteChecklistItemRemote,
  deleteItineraryDay,
  deleteItineraryItem,
  deleteTrip,
  deleteTripBooking,
  deleteTripTraveller,
  fetchCurrencyRates,
  getTripBundle,
  getTripContingency,
  listActivityHistory,
  listChecklistItems,
  listItineraryDays,
  listItineraryItems,
  listSavedTrips,
  listSharedNotes,
  listTripBookings,
  listTripInvitations,
  listTripMemberships,
  revokeTripInvitationRemote,
  toggleChecklistItemRemote,
  updateItineraryItem,
  updateTrip,
  upsertTripContingency,
} from '../services/tripPlannerService';
import { clearLocalDrafts, readLocalDrafts, writeLocalDrafts } from '../utils/localDraftStore';
import { buildTripFingerprint, reorderItems } from '../utils/planner';

const TripPlannerContext = createContext(null);

function makeLocalId(prefix) {
  return `local-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function isLocalId(id) {
  return String(id || '').startsWith('local-');
}

function formatPersistenceError(err, fallback) {
  if (err?.code === 'AUTH_EXPIRED' || err?.status === 401) {
    return 'Your session expired. Sign in again to sync changes — local drafts are preserved.';
  }
  if (err?.code === 'RLS_FORBIDDEN' || err?.status === 403) {
    return 'Permission denied. You can only access or modify your own trips.';
  }
  return err?.message || fallback;
}

export function TripPlannerProvider({ children }) {
  const { session, isAuthenticated } = useAuth();
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const canPersist = Boolean(
    config.isSupabaseConfigured && isAuthenticated && session?.accessToken && isOnline
  );

  const currentUserId = session?.user?.id || null;

  // Hydrate initial local drafts scoped to the current user (or guest).
  const initialDrafts = useMemo(() => readLocalDrafts(currentUserId), [currentUserId]);
  const [trips, setTrips] = useState(initialDrafts.trips);
  const [daysByTrip, setDaysByTrip] = useState(initialDrafts.daysByTrip);
  const [itemsByTrip, setItemsByTrip] = useState(initialDrafts.itemsByTrip);
  const [bundlesByTrip, setBundlesByTrip] = useState({});
  const [currencyRates, setCurrencyRates] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [undoSnapshot, setUndoSnapshot] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const hydratedRef = useRef(false);
  const prevUserIdRef = useRef(session?.user?.id || null);

  // Clear cached private drafts when switching accounts or signing out.
  useEffect(() => {
    const prevUserId = prevUserIdRef.current;
    if (prevUserId && prevUserId !== currentUserId) {
      clearLocalDrafts(prevUserId);
      const nextSnapshot = readLocalDrafts(currentUserId);
      setTrips(nextSnapshot.trips);
      setDaysByTrip(nextSnapshot.daysByTrip);
      setItemsByTrip(nextSnapshot.itemsByTrip);
      setBundlesByTrip({});
      setConflicts([]);
    }
    prevUserIdRef.current = currentUserId;
  }, [currentUserId]);

  // Keep local draft snapshot updated whenever local/dirty trips or itineraries change.
  useEffect(() => {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      return;
    }
    const localOrDirtyTrips = trips.filter(
      (t) => isLocalId(t.id) || t._syncState === 'local_draft' || t._syncState === 'dirty' || t._syncState === 'conflict'
    );
    const relevantIds = new Set(localOrDirtyTrips.map((t) => t.id));
    const draftDays = {};
    const draftItems = {};
    for (const id of relevantIds) {
      if (daysByTrip[id]) draftDays[id] = daysByTrip[id];
      if (itemsByTrip[id]) draftItems[id] = itemsByTrip[id];
    }
    writeLocalDrafts(
      {
        trips: localOrDirtyTrips,
        daysByTrip: draftDays,
        itemsByTrip: draftItems,
      },
      currentUserId
    );
  }, [trips, daysByTrip, itemsByTrip, currentUserId]);

  // Listen to browser online/offline transitions.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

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
      const [serverList, rates] = await Promise.all([
        listSavedTrips(session, { sortBy: 'date_asc' }),
        fetchCurrencyRates().catch(() => []),
      ]);
      setCurrencyRates(Array.isArray(rates) ? rates : []);

      // Merge server trips with any unsynced local drafts without silently overwriting server data.
      setTrips((prev) => {
        const unsyncedLocal = prev.filter((t) => isLocalId(t.id));
        const dirtyServerMap = new Map(
          prev.filter((t) => !isLocalId(t.id) && t._syncState === 'dirty').map((t) => [t.id, t])
        );
        const detectedConflicts = [];

        const merged = serverList.map((serverTrip) => {
          const localDirty = dirtyServerMap.get(serverTrip.id);
          if (localDirty) {
            if (
              localDirty._baseUpdatedAt &&
              serverTrip.updated_at &&
              localDirty._baseUpdatedAt !== serverTrip.updated_at
            ) {
              detectedConflicts.push({
                tripId: serverTrip.id,
                tripName: serverTrip.trip_name,
                localTrip: localDirty,
                serverTrip,
                detectedAt: new Date().toISOString(),
              });
              return { ...localDirty, _syncState: 'conflict' };
            }
            return localDirty;
          }
          return {
            ...serverTrip,
            _syncState: 'synced',
            _baseUpdatedAt: serverTrip.updated_at || null,
          };
        });

        if (detectedConflicts.length > 0) {
          setConflicts(detectedConflicts);
        }
        return [...unsyncedLocal, ...merged];
      });
    } catch (err) {
      setActionError(formatPersistenceError(err, 'Could not load trips from Supabase.'));
    } finally {
      setIsLoading(false);
    }
  }, [canPersist, session]);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const logActivitySafe = useCallback(
    async (tripId, entityType, entityId, action, summary) => {
      if (!canPersist || isLocalId(tripId)) return;
      try {
        const entry = await appendActivityHistory(session, tripId, {
          entity_type: entityType,
          entity_id: entityId,
          action,
          summary,
        });
        if (entry) {
          setTrips((prev) =>
            prev.map((t) =>
              t.id === tripId
                ? { ...t, activity_history: [entry, ...(t.activity_history || [])].slice(0, 50) }
                : t
            )
          );
        }
      } catch {
        // Non-blocking audit log error; primary mutation already succeeded.
      }
    },
    [canPersist, session]
  );

  const loadItinerary = useCallback(
    async (tripId) => {
      if (!canPersist || !tripId || isLocalId(tripId)) return;
      try {
        const [
          days,
          items,
          bundle,
          bookingsRes,
          checklistRes,
          contingencyRes,
          membershipsRes,
          invitationsRes,
          notesRes,
          historyRes,
        ] = await Promise.all([
          listItineraryDays(session, tripId),
          listItineraryItems(session, tripId),
          getTripBundle(session, tripId).catch(() => null),
          listTripBookings(session, tripId).then((data) => ({ ok: true, data })).catch((err) => ({ ok: false, err })),
          listChecklistItems(session, tripId).then((data) => ({ ok: true, data })).catch((err) => ({ ok: false, err })),
          getTripContingency(session, tripId).then((data) => ({ ok: true, data })).catch((err) => ({ ok: false, err })),
          listTripMemberships(session, tripId).then((data) => ({ ok: true, data })).catch((err) => ({ ok: false, err })),
          listTripInvitations(session, tripId).then((data) => ({ ok: true, data })).catch((err) => ({ ok: false, err })),
          listSharedNotes(session, tripId).then((data) => ({ ok: true, data })).catch((err) => ({ ok: false, err })),
          listActivityHistory(session, tripId).then((data) => ({ ok: true, data })).catch((err) => ({ ok: false, err })),
        ]);
        setDaysByTrip((prev) => ({ ...prev, [tripId]: days }));
        setItemsByTrip((prev) => ({ ...prev, [tripId]: items }));
        if (bundle) {
          setBundlesByTrip((prev) => ({ ...prev, [tripId]: bundle }));
        }
        setTrips((prev) =>
          prev.map((t) => {
            if (t.id !== tripId) return t;
            return {
              ...t,
              ...(bookingsRes.ok ? { bookings: bookingsRes.data } : {}),
              ...(checklistRes.ok ? { checklist: checklistRes.data } : {}),
              ...(contingencyRes.ok && contingencyRes.data ? { contingency: contingencyRes.data } : {}),
              ...(membershipsRes.ok ? { memberships: membershipsRes.data } : {}),
              ...(invitationsRes.ok ? { invitations: invitationsRes.data } : {}),
              ...(notesRes.ok ? { shared_notes: notesRes.data } : {}),
              ...(historyRes.ok ? { activity_history: historyRes.data } : {}),
            };
          })
        );
        const extError = [
          bookingsRes,
          checklistRes,
          contingencyRes,
          membershipsRes,
          invitationsRes,
          notesRes,
          historyRes,
        ].find((r) => !r.ok);
        if (extError && !extError.ok && extError.err) {
          setActionError(formatPersistenceError(extError.err, 'Some extended trip tables could not be loaded from Supabase.'));
        }
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not load itinerary details from Supabase.'));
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
      const fingerprint = buildTripFingerprint(normalized);

      if (!canPersist) {
        if (editId) {
          const existing = trips.find((t) => t.id === editId);
          const updated = {
            ...existing,
            ...normalized,
            id: editId,
            updated_at: new Date().toISOString(),
            _syncState: isLocalId(editId) ? 'local_draft' : 'dirty',
            _baseUpdatedAt: existing?._baseUpdatedAt || existing?.updated_at || null,
            _clientFingerprint: fingerprint,
          };
          setTrips((prev) => prev.map((t) => (t.id === editId ? updated : t)));
          setActionSuccess('Updated local draft (not yet synced to Supabase).');
          return updated;
        }

        // Prevent duplicate local draft creation on rapid retries.
        const existingLocalDup = trips.find(
          (t) => isLocalId(t.id) && t._clientFingerprint === fingerprint
        );
        if (existingLocalDup) {
          setActionSuccess('Matching local draft already exists (duplicate prevented).');
          return existingLocalDup;
        }

        const created = {
          ...normalized,
          id: makeLocalId('trip'),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          cached_grand_total: null,
          _syncState: 'local_draft',
          _baseUpdatedAt: null,
          _clientFingerprint: fingerprint,
        };
        setTrips((prev) => [created, ...prev]);
        setActionSuccess('Saved as local draft. Sign in online to sync to your Supabase account.');
        return created;
      }

      setIsMutating(true);
      try {
        let saved;
        if (editId && !isLocalId(editId)) {
          saved = await updateTrip(session, editId, normalized);
          const synced = {
            ...saved,
            _syncState: 'synced',
            _baseUpdatedAt: saved.updated_at || null,
            _clientFingerprint: fingerprint,
          };
          setTrips((prev) => prev.map((t) => (t.id === editId ? synced : t)));
          setActionSuccess(`Saved "${saved.trip_name}" to Supabase.`);
          return synced;
        }

        const duplicateServer = trips.find(
          (t) => !isLocalId(t.id) && buildTripFingerprint(t) === fingerprint
        );
        if (duplicateServer && !editId) {
          setActionSuccess(`Trip "${duplicateServer.trip_name}" already exists (duplicate prevented).`);
          return duplicateServer;
        }

        const res = await createTripIdempotent(session, normalized);
        saved = {
          ...res.trip,
          _syncState: 'synced',
          _baseUpdatedAt: res.trip.updated_at || null,
          _clientFingerprint: fingerprint,
        };
        setTrips((prev) => [saved, ...prev.filter((t) => t.id !== editId)]);
        setActionSuccess(`Created "${saved.trip_name}" in Supabase.`);
        return saved;
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not save trip to Supabase.'));
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session, trips]
  );

  const removeTrip = useCallback(
    async (tripId) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId)) {
        setTrips((prev) => prev.filter((t) => t.id !== tripId));
        setDaysByTrip((prev) => {
          const next = { ...prev };
          delete next[tripId];
          return next;
        });
        setItemsByTrip((prev) => {
          const next = { ...prev };
          delete next[tripId];
          return next;
        });
        setActionSuccess('Trip removed from local drafts.');
        return true;
      }

      setIsMutating(true);
      try {
        await deleteTrip(session, tripId);
        setTrips((prev) => prev.filter((t) => t.id !== tripId));
        setActionSuccess('Trip deleted from Supabase.');
        return true;
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not delete trip.'));
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const syncLocalDrafts = useCallback(async () => {
    clearFeedback();
    if (!canPersist) {
      setActionError('Sign in while online to sync local drafts to Supabase.');
      return { synced: 0, conflicts: 0 };
    }

    const pendingLocal = trips.filter((t) => isLocalId(t.id));
    if (pendingLocal.length === 0) {
      setActionSuccess('All trips are already synced.');
      return { synced: 0, conflicts: 0 };
    }

    setIsSyncing(true);
    let syncedCount = 0;
    try {
      for (const draft of pendingLocal) {
        const res = await createTripIdempotent(session, draft);
        const serverTrip = res.trip;
        const draftDays = daysByTrip[draft.id] || [];
        const draftItems = itemsByTrip[draft.id] || [];
        const dayIdMap = new Map();

        const createdDays = [];
        for (const day of draftDays) {
          const createdDay = await createItineraryDay(session, serverTrip.id, day);
          dayIdMap.set(day.id, createdDay.id);
          createdDays.push(createdDay);
        }

        const createdItems = [];
        for (const item of draftItems) {
          const mappedDayId = dayIdMap.get(item.itinerary_day_id);
          if (!mappedDayId) continue;
          const createdItem = await createItineraryItem(
            session,
            { dayId: mappedDayId, tripId: serverTrip.id },
            item
          );
          createdItems.push(createdItem);
        }

        setTrips((prev) => [
          { ...serverTrip, _syncState: 'synced', _baseUpdatedAt: serverTrip.updated_at || null },
          ...prev.filter((t) => t.id !== draft.id),
        ]);
        setDaysByTrip((prev) => {
          const next = { ...prev };
          delete next[draft.id];
          next[serverTrip.id] = createdDays;
          return next;
        });
        setItemsByTrip((prev) => {
          const next = { ...prev };
          delete next[draft.id];
          next[serverTrip.id] = createdItems;
          return next;
        });
        syncedCount += 1;
      }

      setActionSuccess(`Synced ${syncedCount} local draft trip(s) to Supabase.`);
      return { synced: syncedCount, conflicts: conflicts.length };
    } catch (err) {
      setActionError(formatPersistenceError(err, 'Failed to sync local drafts.'));
      return { synced: syncedCount, conflicts: conflicts.length };
    } finally {
      setIsSyncing(false);
    }
  }, [canPersist, clearFeedback, conflicts.length, daysByTrip, itemsByTrip, session, trips]);

  const resolveConflict = useCallback(
    async (tripId, strategy) => {
      const conflict = conflicts.find((c) => c.tripId === tripId);
      if (!conflict) return;
      clearFeedback();

      if (strategy === 'keep_server') {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? { ...conflict.serverTrip, _syncState: 'synced', _baseUpdatedAt: conflict.serverTrip.updated_at || null }
              : t
          )
        );
        setConflicts((prev) => prev.filter((c) => c.tripId !== tripId));
        setActionSuccess(`Kept server version of "${conflict.tripName}".`);
        return;
      }

      if (strategy === 'keep_local' && canPersist) {
        setIsMutating(true);
        try {
          const saved = await updateTrip(session, tripId, conflict.localTrip);
          setTrips((prev) =>
            prev.map((t) =>
              t.id === tripId
                ? { ...saved, _syncState: 'synced', _baseUpdatedAt: saved.updated_at || null }
                : t
            )
          );
          setConflicts((prev) => prev.filter((c) => c.tripId !== tripId));
          setActionSuccess(`Saved local changes over server version for "${conflict.tripName}".`);
        } catch (err) {
          setActionError(formatPersistenceError(err, 'Could not resolve conflict.'));
        } finally {
          setIsMutating(false);
        }
      }
    },
    [canPersist, clearFeedback, conflicts, session]
  );

  const addTraveller = useCallback(
    async (tripId, traveller) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId)) {
        const localTrav = { ...traveller, id: makeLocalId('trav'), trip_id: tripId };
        setBundlesByTrip((prev) => {
          const cur = prev[tripId] || { travellers: [] };
          return { ...prev, [tripId]: { ...cur, travellers: [...(cur.travellers || []), localTrav] } };
        });
        setActionSuccess('Added traveller to local draft.');
        return localTrav;
      }
      const saved = await addTripTraveller(session, tripId, traveller);
      setBundlesByTrip((prev) => {
        const cur = prev[tripId] || { travellers: [] };
        return { ...prev, [tripId]: { ...cur, travellers: [...(cur.travellers || []), saved] } };
      });
      setActionSuccess(`Added traveller "${saved.label}".`);
      return saved;
    },
    [canPersist, clearFeedback, session]
  );

  const removeTraveller = useCallback(
    async (tripId, travellerId) => {
      clearFeedback();
      if (canPersist && !isLocalId(tripId) && !isLocalId(travellerId)) {
        await deleteTripTraveller(session, travellerId);
      }
      setBundlesByTrip((prev) => {
        const cur = prev[tripId];
        if (!cur) return prev;
        return {
          ...prev,
          [tripId]: { ...cur, travellers: (cur.travellers || []).filter((t) => t.id !== travellerId) },
        };
      });
      setActionSuccess('Removed traveller.');
    },
    [canPersist, clearFeedback, session]
  );

  const addDay = useCallback(
    async (tripId, dayInput) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId)) {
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
        setActionSuccess(`Added Day ${created.day_number} (local draft).`);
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
        setActionError(formatPersistenceError(err, 'Could not add itinerary day.'));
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
      if (!canPersist || isLocalId(dayId)) {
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
        setActionError(formatPersistenceError(err, 'Could not delete itinerary day.'));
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

      if (!canPersist || isLocalId(tripId)) {
        const saved = { ...normalized, id: editId || makeLocalId('item') };
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: editId
            ? (prev[tripId] || []).map((i) => (i.id === editId ? saved : i))
            : [...(prev[tripId] || []), saved],
        }));
        setActionSuccess(editId ? 'Activity updated (local draft).' : 'Activity added (local draft).');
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
        setActionError(formatPersistenceError(err, 'Could not save activity.'));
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
      setUndoSnapshot({ tripId, items: itemsByTrip[tripId] || [] });
      if (!canPersist || isLocalId(itemId)) {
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
        setActionError(formatPersistenceError(err, 'Could not delete activity.'));
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const updateTripMetadata = useCallback((tripId, patch) => {
    setTrips((prev) =>
      prev.map((t) => (t.id === tripId ? { ...t, ...patch } : t))
    );
  }, []);

  const addAttraction = useCallback(
    (tripId, attraction) => {
      setTrips((prev) =>
        prev.map((t) =>
          t.id === tripId
            ? { ...t, saved_attractions: [...(t.saved_attractions || []), attraction] }
            : t
        )
      );
      setActionSuccess(`Saved attraction "${attraction.name}".`);
    },
    []
  );

  const updateAttractionPriority = useCallback((tripId, attractionId, priority) => {
    setTrips((prev) =>
      prev.map((t) =>
        t.id === tripId
          ? {
              ...t,
              saved_attractions: (t.saved_attractions || []).map((a) =>
                a.id === attractionId ? { ...a, priority } : a
              ),
            }
          : t
      )
    );
  }, []);

  const removeAttraction = useCallback((tripId, attractionId) => {
    setTrips((prev) =>
      prev.map((t) =>
        t.id === tripId
          ? {
              ...t,
              saved_attractions: (t.saved_attractions || []).filter((a) => a.id !== attractionId),
            }
          : t
      )
    );
    setActionSuccess('Removed saved attraction.');
  }, []);

  const addUnavailablePeriod = useCallback((tripId, period) => {
    setTrips((prev) =>
      prev.map((t) =>
        t.id === tripId
          ? { ...t, unavailable_periods: [...(t.unavailable_periods || []), period] }
          : t
      )
    );
  }, []);

  const removeUnavailablePeriod = useCallback((tripId, periodId) => {
    setTrips((prev) =>
      prev.map((t) =>
        t.id === tripId
          ? {
              ...t,
              unavailable_periods: (t.unavailable_periods || []).filter((p) => p.id !== periodId),
            }
          : t
      )
    );
  }, []);

  const addInvitation = useCallback(
    async (tripId, invitation) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId)) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  invitations: [...(t.invitations || []), invitation],
                }
              : t
          )
        );
        setActionSuccess(`Invitation staged locally for ${invitation.email} (not yet synced to Supabase).`);
        return invitation;
      }
      setIsMutating(true);
      try {
        const saved = await createTripInvitation(session, tripId, invitation);
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId ? { ...t, invitations: [saved, ...(t.invitations || [])] } : t
          )
        );
        await logActivitySafe(tripId, 'trip_invitation', saved?.id, 'invited', `Invited ${saved?.email || invitation.email}`);
        setActionSuccess(`Created invitation record for ${saved?.email || invitation.email} in Supabase (email delivery requires a configured provider).`);
        return saved;
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not create invitation in Supabase.'));
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session]
  );

  const revokeInvitation = useCallback(
    async (tripId, invitationId) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId) || String(invitationId).startsWith('inv-')) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  invitations: (t.invitations || []).map((inv) =>
                    inv.id === invitationId ? { ...inv, status: 'revoked' } : inv
                  ),
                }
              : t
          )
        );
        setActionSuccess('Invitation revoked locally.');
        return;
      }
      setIsMutating(true);
      try {
        await revokeTripInvitationRemote(session, invitationId);
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  invitations: (t.invitations || []).map((inv) =>
                    inv.id === invitationId ? { ...inv, status: 'revoked' } : inv
                  ),
                }
              : t
          )
        );
        await logActivitySafe(tripId, 'trip_invitation', invitationId, 'revoked', 'Revoked trip invitation');
        setActionSuccess('Invitation revoked in Supabase.');
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not revoke invitation in Supabase.'));
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session]
  );

  const addSharedNote = useCallback(
    async (tripId, note) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId)) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  shared_notes: [note, ...(t.shared_notes || [])],
                }
              : t
          )
        );
        setActionSuccess('Shared note saved locally (not yet synced to Supabase).');
        return note;
      }
      setIsMutating(true);
      try {
        const saved = await createSharedNote(session, tripId, note.content);
        const enriched = { ...saved, author_label: note.author_label || 'You' };
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId ? { ...t, shared_notes: [enriched, ...(t.shared_notes || [])] } : t
          )
        );
        await logActivitySafe(tripId, 'trip_shared_note', saved?.id, 'created', 'Added shared trip note');
        setActionSuccess('Shared note saved to Supabase.');
        return enriched;
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not save shared note to Supabase.'));
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session]
  );

  const addBooking = useCallback(
    async (tripId, booking) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId)) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  bookings: [booking, ...(t.bookings || [])],
                }
              : t
          )
        );
        setActionSuccess(`Saved reservation "${booking.provider}" locally (not yet synced to Supabase).`);
        return booking;
      }
      setIsMutating(true);
      try {
        const saved = await createTripBooking(session, tripId, booking);
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId ? { ...t, bookings: [saved, ...(t.bookings || [])] } : t
          )
        );
        await logActivitySafe(tripId, 'trip_booking', saved?.id, 'created', `Added booking "${saved?.provider || booking.provider}"`);
        setActionSuccess(`Saved reservation "${saved?.provider || booking.provider}" to Supabase.`);
        return saved;
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not save reservation to Supabase.'));
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session]
  );

  const removeBooking = useCallback(
    async (tripId, bookingId) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId) || String(bookingId).startsWith('bk-')) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  bookings: (t.bookings || []).filter((b) => b.id !== bookingId),
                }
              : t
          )
        );
        setActionSuccess('Removed reservation locally.');
        return;
      }
      setIsMutating(true);
      try {
        await deleteTripBooking(session, bookingId);
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? { ...t, bookings: (t.bookings || []).filter((b) => b.id !== bookingId) }
              : t
          )
        );
        await logActivitySafe(tripId, 'trip_booking', bookingId, 'deleted', 'Removed trip booking');
        setActionSuccess('Removed reservation from Supabase.');
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not delete reservation from Supabase.'));
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session]
  );

  const addChecklistItem = useCallback(
    async (tripId, item) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId)) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  checklist: [...(t.checklist || []), item],
                }
              : t
          )
        );
        setActionSuccess('Added checklist item locally (not yet synced to Supabase).');
        return item;
      }
      setIsMutating(true);
      try {
        const saved = await createChecklistItem(session, tripId, item);
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId ? { ...t, checklist: [...(t.checklist || []), saved] } : t
          )
        );
        await logActivitySafe(tripId, 'trip_checklist_item', saved?.id, 'created', `Added checklist item "${saved?.title || item.title}"`);
        setActionSuccess('Added checklist item to Supabase.');
        return saved;
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not save checklist item to Supabase.'));
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session]
  );

  const toggleChecklistItem = useCallback(
    async (tripId, itemId) => {
      clearFeedback();
      const targetTrip = trips.find((t) => t.id === tripId);
      const targetItem = (targetTrip?.checklist || []).find((i) => i.id === itemId);
      const nextCompleted = !targetItem?.completed;

      if (!canPersist || isLocalId(tripId) || String(itemId).startsWith('chk-')) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  checklist: (t.checklist || []).map((i) =>
                    i.id === itemId ? { ...i, completed: nextCompleted } : i
                  ),
                }
              : t
          )
        );
        return;
      }
      setIsMutating(true);
      try {
        await toggleChecklistItemRemote(session, itemId, nextCompleted);
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  checklist: (t.checklist || []).map((i) =>
                    i.id === itemId ? { ...i, completed: nextCompleted } : i
                  ),
                }
              : t
          )
        );
        await logActivitySafe(tripId, 'trip_checklist_item', itemId, 'updated', `Marked checklist item ${nextCompleted ? 'complete' : 'incomplete'}`);
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not update checklist item in Supabase.'));
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session, trips]
  );

  const removeChecklistItem = useCallback(
    async (tripId, itemId) => {
      clearFeedback();
      if (!canPersist || isLocalId(tripId) || String(itemId).startsWith('chk-')) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  checklist: (t.checklist || []).filter((i) => i.id !== itemId),
                }
              : t
          )
        );
        return;
      }
      setIsMutating(true);
      try {
        await deleteChecklistItemRemote(session, itemId);
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? { ...t, checklist: (t.checklist || []).filter((i) => i.id !== itemId) }
              : t
          )
        );
        await logActivitySafe(tripId, 'trip_checklist_item', itemId, 'deleted', 'Removed checklist item');
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not delete checklist item from Supabase.'));
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session]
  );

  const updateContingency = useCallback(
    async (tripId, patch) => {
      clearFeedback();
      const targetTrip = trips.find((t) => t.id === tripId);
      const nextContingency = { ...(targetTrip?.contingency || {}), ...patch };

      if (!canPersist || isLocalId(tripId)) {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === tripId
              ? {
                  ...t,
                  _syncState: isLocalId(tripId) ? 'local_draft' : 'dirty',
                  contingency: nextContingency,
                }
              : t
          )
        );
        return;
      }
      setIsMutating(true);
      try {
        const saved = await upsertTripContingency(session, tripId, nextContingency);
        setTrips((prev) =>
          prev.map((t) => (t.id === tripId ? { ...t, contingency: saved || nextContingency } : t))
        );
        await logActivitySafe(tripId, 'trip_contingency', tripId, 'updated', 'Updated contingency plan');
        setActionSuccess('Contingency plan saved to Supabase.');
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not save contingency plan to Supabase.'));
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, logActivitySafe, session, trips]
  );

  const duplicateActivity = useCallback(
    async (tripId, item) => {
      return await saveActivity(tripId, item.itinerary_day_id, {
        ...item,
        title: `${item.title} (Copy)`,
      });
    },
    [saveActivity]
  );

  const moveActivityToDay = useCallback(
    async (tripId, itemId, targetDayId) => {
      const prevItems = itemsByTrip[tripId] || [];
      const target = prevItems.find((i) => i.id === itemId);
      if (!target || target.itinerary_day_id === targetDayId) return;

      clearFeedback();
      if (!canPersist || isLocalId(tripId) || isLocalId(itemId)) {
        setUndoSnapshot({ tripId, items: prevItems });
        const updated = { ...target, itinerary_day_id: targetDayId };
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: (prev[tripId] || []).map((i) => (i.id === itemId ? updated : i)),
        }));
        setActionSuccess(`Moved "${target.title}" to another day (local draft).`);
        return;
      }

      setIsMutating(true);
      try {
        const saved = await updateItineraryItem(session, itemId, { itinerary_day_id: targetDayId });
        setUndoSnapshot({ tripId, items: prevItems });
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: (prev[tripId] || []).map((i) => (i.id === itemId ? (saved || { ...target, itinerary_day_id: targetDayId }) : i)),
        }));
        await logActivitySafe(tripId, 'trip_itinerary_item', itemId, 'updated', `Moved "${target.title}" to another day`);
        setActionSuccess(`Moved "${target.title}" to another day.`);
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not move activity to another day in Supabase.'));
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, itemsByTrip, logActivitySafe, session]
  );

  const undoLastItineraryChange = useCallback(() => {
    if (!undoSnapshot) return;
    setItemsByTrip((prev) => ({
      ...prev,
      [undoSnapshot.tripId]: undoSnapshot.items,
    }));
    setUndoSnapshot(null);
    setActionSuccess('Undid last itinerary change locally.');
  }, [undoSnapshot]);

  const moveActivity = useCallback(
    async (tripId, dayId, index, direction) => {
      const allItems = itemsByTrip[tripId] || [];
      const dayItems = allItems.filter((i) => i.itinerary_day_id === dayId);
      const otherItems = allItems.filter((i) => i.itinerary_day_id !== dayId);
      const reordered = reorderItems(dayItems, index, direction);

      if (!canPersist || isLocalId(tripId)) {
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: [...otherItems, ...reordered],
        }));
        return;
      }

      setIsMutating(true);
      try {
        await Promise.all(
          reordered.map((item) =>
            updateItineraryItem(session, item.id, { sort_order: item.sort_order })
          )
        );
        setItemsByTrip((prev) => ({
          ...prev,
          [tripId]: [...otherItems, ...reordered],
        }));
        await logActivitySafe(tripId, 'trip_itinerary_day', dayId, 'reordered', 'Reordered day activities');
      } catch (err) {
        setActionError(formatPersistenceError(err, 'Could not persist reordered activities to Supabase.'));
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, itemsByTrip, logActivitySafe, session]
  );

  const pendingDraftCount = useMemo(
    () => trips.filter((t) => isLocalId(t.id) || t._syncState === 'dirty').length,
    [trips]
  );

  const value = useMemo(
    () => ({
      trips,
      daysByTrip,
      itemsByTrip,
      bundlesByTrip,
      currencyRates,
      conflicts,
      pendingDraftCount,
      canPersist,
      isOnline,
      isAuthenticated,
      isSupabaseConfigured: config.isSupabaseConfigured,
      isLoading,
      isMutating,
      isSyncing,
      actionError,
      actionSuccess,
      clearFeedback,
      reloadTrips: loadTrips,
      loadItinerary,
      saveTrip,
      removeTrip,
      syncLocalDrafts,
      resolveConflict,
      addTraveller,
      removeTraveller,
      updateTripMetadata,
      addAttraction,
      updateAttractionPriority,
      removeAttraction,
      addUnavailablePeriod,
      removeUnavailablePeriod,
      addInvitation,
      revokeInvitation,
      addSharedNote,
      addBooking,
      removeBooking,
      addChecklistItem,
      toggleChecklistItem,
      removeChecklistItem,
      updateContingency,
      duplicateActivity,
      moveActivityToDay,
      canUndoItinerary: Boolean(undoSnapshot),
      undoLastItineraryChange,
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
      bundlesByTrip,
      currencyRates,
      conflicts,
      pendingDraftCount,
      canPersist,
      isOnline,
      isAuthenticated,
      isLoading,
      isMutating,
      isSyncing,
      actionError,
      actionSuccess,
      clearFeedback,
      loadTrips,
      loadItinerary,
      saveTrip,
      removeTrip,
      syncLocalDrafts,
      resolveConflict,
      addTraveller,
      removeTraveller,
      updateTripMetadata,
      addAttraction,
      updateAttractionPriority,
      removeAttraction,
      addUnavailablePeriod,
      removeUnavailablePeriod,
      addInvitation,
      revokeInvitation,
      addSharedNote,
      addBooking,
      removeBooking,
      addChecklistItem,
      toggleChecklistItem,
      removeChecklistItem,
      updateContingency,
      duplicateActivity,
      moveActivityToDay,
      undoSnapshot,
      undoLastItineraryChange,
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
