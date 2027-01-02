import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { config } from '../../../services/config';
import { calculateTripCosts } from '../calculationEngine';
import { normalizeCurrencyCode } from '../currencies';
import { createEmptyTripBundle } from '../constants';
import {
  computeBudgetVariance,
  computeCostScenarios,
  generateCostRecommendations,
} from '../utils/costIntelligence';
import {
  readCachedFxRates,
  writeCachedFxRates,
} from '../utils/fxCache';
import {
  clearLocalCostDraft,
  readLocalCostDraft,
  writeLocalCostDraft,
} from '../utils/localCostDraft';
import {
  computeInflationAdjustedCost,
  filterComparableCpiSeries,
} from '../utils/cpiAdapter';
import {
  addTripTraveller,
  createAccommodationItem,
  createExpenseItem,
  createTransportItem,
  createTrip,
  deleteAccommodationItem,
  deleteExpenseItem,
  deleteTransportItem,
  deleteTrip,
  deleteTripTraveller,
  duplicateTrip,
  fetchCurrencyRates,
  fetchDemoScenarios,
  fetchLatestOfficialSyncRun,
  fetchOfficialCpiIndices,
  getTripBundle,
  listSavedTrips,
  syncTripCachedTotal,
  updateAccommodationItem,
  updateExpenseItem,
  updateTransportItem,
  updateTrip,
  upsertTripBudgetSettings,
} from '../services/costCalculatorService';

const CostCalculatorContext = createContext(null);

function makeLocalId(prefix) {
  return `draft-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function CostCalculatorProvider({ children }) {
  const { session, isAuthenticated } = useAuth();
  const currentUserId = session?.user?.id || null;

  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [bundle, setBundle] = useState(() => {
    const saved = readLocalCostDraft(currentUserId);
    return saved?.bundle || createEmptyTripBundle('INR');
  });
  const [savedTrips, setSavedTrips] = useState([]);
  const [rates, setRates] = useState(() => readCachedFxRates().envelope?.rates || []);
  const [fxCacheInfo, setFxCacheInfo] = useState(() => {
    const cached = readCachedFxRates();
    return {
      source: cached.envelope?.source || null,
      fetchedAt: cached.envelope?.fetchedAt || null,
      expiresAt: cached.envelope?.expiresAt || null,
      isExpired: cached.isExpired,
      usingOfflineCache: Boolean(cached.envelope),
    };
  });
  const [demoScenarios, setDemoScenarios] = useState([]);
  const [officialCpi, setOfficialCpi] = useState([]);
  const [latestCpiSync, setLatestCpiSync] = useState(null);
  const [cpiError, setCpiError] = useState(null);
  const [isLoadingCpi, setIsLoadingCpi] = useState(false);
  const [manualRatesByPair, setManualRatesByPair] = useState({});

  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isLoadingTrips, setIsLoadingTrips] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const canPersist = Boolean(config.isSupabaseConfigured && isAuthenticated && session?.accessToken && isOnline);
  const isSavedTrip = Boolean(bundle.trip?.id);

  // Track browser connectivity for offline fallback & draft state.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist local draft isolated by user ID for seamless guest & offline editing.
  useEffect(() => {
    if (!bundle?.trip?.id) {
      writeLocalCostDraft(bundle, currentUserId, 'local_draft');
    } else if (!isOnline) {
      writeLocalCostDraft(bundle, currentUserId, 'dirty');
    }
  }, [bundle, currentUserId, isOnline]);

  const clearFeedback = useCallback(() => {
    setActionError(null);
    setActionSuccess(null);
  }, []);

  const refreshSavedTrips = useCallback(
    async (filters = {}) => {
      if (!canPersist) {
        setSavedTrips([]);
        return [];
      }
      setIsLoadingTrips(true);
      try {
        const list = await listSavedTrips(session, filters);
        setSavedTrips(list);
        return list;
      } catch (err) {
        setActionError(err.message || 'Could not load saved trips.');
        return [];
      } finally {
        setIsLoadingTrips(false);
      }
    },
    [canPersist, session]
  );

  const loadReferenceAndTrips = useCallback(async () => {
    setIsLoadingInitial(true);
    setLoadError(null);

    if (!config.isSupabaseConfigured) {
      setRates([]);
      setDemoScenarios([]);
      setOfficialCpi([]);
      setLatestCpiSync(null);
      setCpiError(null);
      setSavedTrips([]);
      setIsLoadingInitial(false);
      return;
    }

    try {
      setIsLoadingCpi(true);
      setCpiError(null);
      const [rateRows, demoRows, cpiResult, syncResult] = await Promise.all([
        fetchCurrencyRates().catch(() => []),
        fetchDemoScenarios().catch(() => []),
        fetchOfficialCpiIndices({ limit: 120 }).then(
          (data) => ({ ok: true, data }),
          (err) => ({ ok: false, error: err })
        ),
        fetchLatestOfficialSyncRun('mospi_cpi').then(
          (data) => ({ ok: true, data }),
          () => ({ ok: false, data: null })
        ),
      ]);
      if (rateRows.length > 0) {
        const envelope = writeCachedFxRates(rateRows, { source: 'supabase_currency_rates' });
        if (envelope) {
          setFxCacheInfo({
            source: envelope.source,
            fetchedAt: envelope.fetchedAt,
            expiresAt: envelope.expiresAt,
            isExpired: false,
            usingOfflineCache: false,
          });
        }
        setRates(rateRows);
      } else {
        const cached = readCachedFxRates();
        if (cached.envelope) {
          setRates(cached.envelope.rates);
          setFxCacheInfo({
            source: cached.envelope.source,
            fetchedAt: cached.envelope.fetchedAt,
            expiresAt: cached.envelope.expiresAt,
            isExpired: cached.isExpired,
            usingOfflineCache: true,
          });
        }
      }
      setDemoScenarios(demoRows);
      if (cpiResult.ok) {
        setOfficialCpi(cpiResult.data);
      } else {
        setOfficialCpi([]);
        setCpiError(cpiResult.error?.message || 'Official CPI reference data could not be loaded.');
      }
      setLatestCpiSync(syncResult.ok ? syncResult.data : null);
      setIsLoadingCpi(false);

      if (isAuthenticated && session?.accessToken) {
        const trips = await listSavedTrips(session);
        setSavedTrips(trips);
        if (trips.length > 0 && !bundle.trip?.id) {
          const loaded = await getTripBundle(session, trips[0].id);
          setBundle(loaded);
        }
      } else {
        setSavedTrips([]);
      }
    } catch (err) {
      setLoadError(err.message || 'Failed to load cost calculator workspace.');
    } finally {
      setIsLoadingInitial(false);
    }
  }, [isAuthenticated, session?.accessToken]);

  useEffect(() => {
    loadReferenceAndTrips();
  }, [loadReferenceAndTrips]);

  const effectiveManualRates = useMemo(() => {
    const map = { ...manualRatesByPair };
    const settings = bundle.budgetSettings || {};
    const base = normalizeCurrencyCode(settings.base_currency || bundle.trip?.primary_currency);
    const target = normalizeCurrencyCode(settings.target_currency || bundle.trip?.primary_currency);
    const rate = Number(settings.exchange_rate);
    if (base && target && base !== target && Number.isFinite(rate) && rate > 0) {
      if (!map[`${base}->${target}`]) {
        map[`${base}->${target}`] = rate;
      }
      if (!map[`${target}->${base}`]) {
        map[`${target}->${base}`] = 1 / rate;
      }
    }
    return map;
  }, [bundle.budgetSettings, bundle.trip?.primary_currency, manualRatesByPair]);

  const calculation = useMemo(
    () =>
      calculateTripCosts({
        trip: bundle.trip,
        transports: bundle.transports,
        accommodations: bundle.accommodations,
        expenses: bundle.expenses,
        currencySettings: bundle.budgetSettings || {},
        rates,
        manualRatesByPair: effectiveManualRates,
      }),
    [bundle, rates, effectiveManualRates]
  );

  const scenarios = useMemo(() => computeCostScenarios(calculation), [calculation]);
  const budgetVariance = useMemo(() => computeBudgetVariance(calculation), [calculation]);
  const recommendations = useMemo(
    () =>
      generateCostRecommendations(calculation, {
        hasFuelOrTransport: (bundle.transports || []).length > 0,
        hasHiddenFeeItems: (bundle.expenses || []).some((e) => e.section === 'hidden'),
      }),
    [calculation, bundle.transports, bundle.expenses]
  );

  const cpiAdjustment = useMemo(() => {
    const series = filterComparableCpiSeries(officialCpi);
    if (series.length < 2) {
      return computeInflationAdjustedCost({
        amount: calculation.grandTotal,
        fromRecord: null,
        toRecord: null,
      });
    }
    return computeInflationAdjustedCost({
      amount: calculation.grandTotal,
      fromRecord: series[0],
      toRecord: series[series.length - 1],
    });
  }, [officialCpi, calculation.grandTotal]);

  const syncCachedTotalIfSaved = useCallback(
    async (nextBundle) => {
      if (!canPersist || !nextBundle?.trip?.id) return;
      try {
        const { trip: updatedTrip } = await syncTripCachedTotal(session, {
          ...nextBundle,
          rates,
        });
        if (updatedTrip) {
          setBundle((prev) =>
            prev.trip?.id === updatedTrip.id ? { ...prev, trip: updatedTrip } : prev
          );
          setSavedTrips((prev) =>
            prev.map((t) => (t.id === updatedTrip.id ? updatedTrip : t))
          );
        }
      } catch (err) {
        setActionError(`Changes saved, but cached total summary sync failed: ${err.message}`);
      }
    },
    [canPersist, rates, session]
  );

  const openSavedTrip = useCallback(
    async (tripId) => {
      clearFeedback();
      if (!canPersist) {
        setActionError('Sign in with Supabase configured to open saved trips.');
        return null;
      }
      setIsMutating(true);
      try {
        const loaded = await getTripBundle(session, tripId);
        setBundle(loaded);
        setActionSuccess(`Opened "${loaded.trip.trip_name}".`);
        return loaded;
      } catch (err) {
        setActionError(err.message || 'Could not open saved trip.');
        return null;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const startNewDraft = useCallback(
    (currency = 'INR') => {
      clearFeedback();
      clearLocalCostDraft(currentUserId);
      setBundle(createEmptyTripBundle(currency));
      setActionSuccess('Started a fresh trip draft.');
    },
    [clearFeedback, currentUserId]
  );

  const saveTripAndSettings = useCallback(
    async ({ tripData, settingsData, forceNew = false }) => {
      clearFeedback();
      const nextSettings = {
        ...bundle.budgetSettings,
        ...settingsData,
      };
      const nextTrip = {
        ...bundle.trip,
        ...tripData,
      };

      if (!canPersist) {
        const localBundle = {
          ...bundle,
          trip: { ...nextTrip, id: null },
          budgetSettings: nextSettings,
        };
        setBundle(localBundle);
        setActionSuccess('Updated unsaved local draft. Sign in with Supabase configured to persist to your account.');
        return { savedToCloud: false, bundle: localBundle };
      }

      setIsMutating(true);
      try {
        let updatedBundle;
        if (!nextTrip.id || forceNew) {
          const created = await createTrip(session, {
            trip: nextTrip,
            budgetSettings: nextSettings,
            travellers: bundle.travellers,
          });
          updatedBundle = {
            trip: created.trip,
            budgetSettings: created.budgetSettings || nextSettings,
            travellers: created.travellers || [],
            transports: [],
            accommodations: [],
            expenses: [],
          };
          setActionSuccess(`Saved new trip "${created.trip.trip_name}".`);
        } else {
          const [updatedTrip, updatedSettings] = await Promise.all([
            updateTrip(session, nextTrip.id, nextTrip),
            upsertTripBudgetSettings(session, nextTrip.id, nextSettings),
          ]);
          updatedBundle = {
            ...bundle,
            trip: updatedTrip,
            budgetSettings: { ...nextSettings, ...updatedSettings },
          };
          setActionSuccess(`Saved configuration for "${updatedTrip.trip_name}".`);
        }

        setBundle(updatedBundle);
        await syncCachedTotalIfSaved(updatedBundle);
        await refreshSavedTrips();
        return { savedToCloud: true, bundle: updatedBundle };
      } catch (err) {
        setActionError(err.message || 'Failed to save trip configuration.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [bundle, canPersist, clearFeedback, refreshSavedTrips, session, syncCachedTotalIfSaved]
  );

  const saveTransport = useCallback(
    async (item, editId = null) => {
      clearFeedback();
      if (!canPersist || !bundle.trip?.id) {
        const nextItem = { ...item, id: editId || makeLocalId('tr') };
        const nextList = editId
          ? bundle.transports.map((t) => (t.id === editId ? nextItem : t))
          : [...bundle.transports, nextItem];
        setBundle((prev) => ({ ...prev, transports: nextList }));
        setActionSuccess(editId ? 'Updated transport item in draft.' : 'Added transport item to draft.');
        return nextItem;
      }

      setIsMutating(true);
      try {
        const saved = editId
          ? await updateTransportItem(session, editId, bundle.trip.id, item)
          : await createTransportItem(session, bundle.trip.id, item);
        const nextList = editId
          ? bundle.transports.map((t) => (t.id === editId ? saved : t))
          : [...bundle.transports, saved];
        const nextBundle = { ...bundle, transports: nextList };
        setBundle(nextBundle);
        setActionSuccess(editId ? 'Updated transport item.' : 'Added transport item.');
        await syncCachedTotalIfSaved(nextBundle);
        return saved;
      } catch (err) {
        setActionError(err.message || 'Could not save transport entry.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [bundle, canPersist, clearFeedback, session, syncCachedTotalIfSaved]
  );

  const removeTransport = useCallback(
    async (transportId) => {
      clearFeedback();
      if (!canPersist || !bundle.trip?.id || String(transportId).startsWith('draft-')) {
        setBundle((prev) => ({
          ...prev,
          transports: prev.transports.filter((t) => t.id !== transportId),
        }));
        setActionSuccess('Removed transport item from draft.');
        return;
      }

      setIsMutating(true);
      try {
        await deleteTransportItem(session, transportId);
        const nextBundle = {
          ...bundle,
          transports: bundle.transports.filter((t) => t.id !== transportId),
        };
        setBundle(nextBundle);
        setActionSuccess('Deleted transport item.');
        await syncCachedTotalIfSaved(nextBundle);
      } catch (err) {
        setActionError(err.message || 'Could not delete transport item.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [bundle, canPersist, clearFeedback, session, syncCachedTotalIfSaved]
  );

  const saveAccommodation = useCallback(
    async (stay, editId = null) => {
      clearFeedback();
      const tripDates =
        bundle.trip?.departure_date && bundle.trip?.return_date
          ? { departure_date: bundle.trip.departure_date, return_date: bundle.trip.return_date }
          : null;

      if (!canPersist || !bundle.trip?.id) {
        const nextStay = { ...stay, id: editId || makeLocalId('stay') };
        const nextList = editId
          ? bundle.accommodations.map((s) => (s.id === editId ? nextStay : s))
          : [...bundle.accommodations, nextStay];
        setBundle((prev) => ({ ...prev, accommodations: nextList }));
        setActionSuccess(editId ? 'Updated accommodation stay in draft.' : 'Added accommodation stay to draft.');
        return nextStay;
      }

      setIsMutating(true);
      try {
        const saved = editId
          ? await updateAccommodationItem(session, editId, bundle.trip.id, stay, { tripDates })
          : await createAccommodationItem(session, bundle.trip.id, stay, { tripDates });
        const nextList = editId
          ? bundle.accommodations.map((s) => (s.id === editId ? saved : s))
          : [...bundle.accommodations, saved];
        const nextBundle = { ...bundle, accommodations: nextList };
        setBundle(nextBundle);
        setActionSuccess(editId ? 'Updated accommodation stay.' : 'Added accommodation stay.');
        await syncCachedTotalIfSaved(nextBundle);
        return saved;
      } catch (err) {
        setActionError(err.message || 'Could not save accommodation stay.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [bundle, canPersist, clearFeedback, session, syncCachedTotalIfSaved]
  );

  const removeAccommodation = useCallback(
    async (stayId) => {
      clearFeedback();
      if (!canPersist || !bundle.trip?.id || String(stayId).startsWith('draft-')) {
        setBundle((prev) => ({
          ...prev,
          accommodations: prev.accommodations.filter((s) => s.id !== stayId),
        }));
        setActionSuccess('Removed accommodation stay from draft.');
        return;
      }

      setIsMutating(true);
      try {
        await deleteAccommodationItem(session, stayId);
        const nextBundle = {
          ...bundle,
          accommodations: bundle.accommodations.filter((s) => s.id !== stayId),
        };
        setBundle(nextBundle);
        setActionSuccess('Deleted accommodation stay.');
        await syncCachedTotalIfSaved(nextBundle);
      } catch (err) {
        setActionError(err.message || 'Could not delete accommodation stay.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [bundle, canPersist, clearFeedback, session, syncCachedTotalIfSaved]
  );

  const saveExpense = useCallback(
    async (expense, editId = null) => {
      clearFeedback();
      const tripDates =
        bundle.trip?.departure_date && bundle.trip?.return_date
          ? { departure_date: bundle.trip.departure_date, return_date: bundle.trip.return_date }
          : null;

      if (!canPersist || !bundle.trip?.id) {
        const nextExp = { ...expense, id: editId || makeLocalId('exp') };
        const nextList = editId
          ? bundle.expenses.map((e) => (e.id === editId ? nextExp : e))
          : [...bundle.expenses, nextExp];
        setBundle((prev) => ({ ...prev, expenses: nextList }));
        setActionSuccess(editId ? 'Updated expense entry in draft.' : 'Added expense entry to draft.');
        return nextExp;
      }

      setIsMutating(true);
      try {
        const saved = editId
          ? await updateExpenseItem(session, editId, bundle.trip.id, expense, { tripDates })
          : await createExpenseItem(session, bundle.trip.id, expense, { tripDates });
        const nextList = editId
          ? bundle.expenses.map((e) => (e.id === editId ? saved : e))
          : [...bundle.expenses, saved];
        const nextBundle = { ...bundle, expenses: nextList };
        setBundle(nextBundle);
        setActionSuccess(editId ? 'Updated expense entry.' : 'Added expense entry.');
        await syncCachedTotalIfSaved(nextBundle);
        return saved;
      } catch (err) {
        setActionError(err.message || 'Could not save expense entry.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [bundle, canPersist, clearFeedback, session, syncCachedTotalIfSaved]
  );

  const removeExpense = useCallback(
    async (expenseId) => {
      clearFeedback();
      if (!canPersist || !bundle.trip?.id || String(expenseId).startsWith('draft-')) {
        setBundle((prev) => ({
          ...prev,
          expenses: prev.expenses.filter((e) => e.id !== expenseId),
        }));
        setActionSuccess('Removed expense entry from draft.');
        return;
      }

      setIsMutating(true);
      try {
        await deleteExpenseItem(session, expenseId);
        const nextBundle = {
          ...bundle,
          expenses: bundle.expenses.filter((e) => e.id !== expenseId),
        };
        setBundle(nextBundle);
        setActionSuccess('Deleted expense entry.');
        await syncCachedTotalIfSaved(nextBundle);
      } catch (err) {
        setActionError(err.message || 'Could not delete expense entry.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [bundle, canPersist, clearFeedback, session, syncCachedTotalIfSaved]
  );

  const cloneSavedTrip = useCallback(
    async (sourceTripId, newName = '') => {
      clearFeedback();
      if (!canPersist) {
        setActionError('Sign in with Supabase configured to duplicate saved trips.');
        return null;
      }
      setIsMutating(true);
      try {
        const cloned = await duplicateTrip(session, sourceTripId, newName);
        setBundle(cloned);
        await syncCachedTotalIfSaved(cloned);
        await refreshSavedTrips();
        setActionSuccess(`Duplicated trip as "${cloned.trip.trip_name}".`);
        return cloned;
      } catch (err) {
        setActionError(err.message || 'Could not duplicate trip.');
        return null;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, refreshSavedTrips, session, syncCachedTotalIfSaved]
  );

  const removeSavedTrip = useCallback(
    async (tripId) => {
      clearFeedback();
      if (!canPersist) {
        setActionError('Sign in with Supabase configured to delete saved trips.');
        return false;
      }
      setIsMutating(true);
      try {
        await deleteTrip(session, tripId);
        if (bundle.trip?.id === tripId) {
          setBundle(createEmptyTripBundle(bundle.trip.primary_currency || 'INR'));
        }
        await refreshSavedTrips();
        setActionSuccess('Trip deleted permanently.');
        return true;
      } catch (err) {
        setActionError(err.message || 'Could not delete trip.');
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [bundle.trip?.id, bundle.trip?.primary_currency, canPersist, clearFeedback, refreshSavedTrips, session]
  );

  const setManualRateForPair = useCallback((fromCurrency, toCurrency, rateValue) => {
    const src = normalizeCurrencyCode(fromCurrency);
    const dst = normalizeCurrencyCode(toCurrency);
    const numeric = Number(rateValue);
    if (!src || !dst || !Number.isFinite(numeric) || numeric <= 0) return;
    setManualRatesByPair((prev) => ({
      ...prev,
      [`${src}->${dst}`]: numeric,
    }));
  }, []);

  const value = useMemo(
    () => ({
      bundle,
      setBundle,
      savedTrips,
      rates,
      fxCacheInfo,
      isOnline,
      demoScenarios,
      officialCpi,
      latestCpiSync,
      cpiError,
      isLoadingCpi,
      calculation,
      scenarios,
      budgetVariance,
      recommendations,
      cpiAdjustment,
      canPersist,
      isSavedTrip,
      isSupabaseConfigured: config.isSupabaseConfigured,
      isAuthenticated,
      isLoadingInitial,
      isLoadingTrips,
      isMutating,
      loadError,
      actionError,
      actionSuccess,
      clearFeedback,
      reloadAll: loadReferenceAndTrips,
      refreshSavedTrips,
      openSavedTrip,
      startNewDraft,
      saveTripAndSettings,
      saveTransport,
      removeTransport,
      saveAccommodation,
      removeAccommodation,
      saveExpense,
      removeExpense,
      cloneSavedTrip,
      removeSavedTrip,
      manualRatesByPair: effectiveManualRates,
      setManualRateForPair,
    }),
    [
      bundle,
      savedTrips,
      rates,
      fxCacheInfo,
      isOnline,
      demoScenarios,
      officialCpi,
      latestCpiSync,
      cpiError,
      isLoadingCpi,
      calculation,
      scenarios,
      budgetVariance,
      recommendations,
      cpiAdjustment,
      canPersist,
      isSavedTrip,
      isAuthenticated,
      isLoadingInitial,
      isLoadingTrips,
      isMutating,
      loadError,
      actionError,
      actionSuccess,
      clearFeedback,
      loadReferenceAndTrips,
      refreshSavedTrips,
      openSavedTrip,
      startNewDraft,
      saveTripAndSettings,
      saveTransport,
      removeTransport,
      saveAccommodation,
      removeAccommodation,
      saveExpense,
      removeExpense,
      cloneSavedTrip,
      removeSavedTrip,
      effectiveManualRates,
      setManualRateForPair,
    ]
  );

  return (
    <CostCalculatorContext.Provider value={value}>
      {children}
    </CostCalculatorContext.Provider>
  );
}

export function useCostCalculator() {
  const ctx = useContext(CostCalculatorContext);
  if (!ctx) {
    throw new Error('useCostCalculator must be used within a CostCalculatorProvider.');
  }
  return ctx;
}
