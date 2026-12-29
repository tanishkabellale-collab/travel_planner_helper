import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { config } from '../../../services/config';
import { DEMO_BENCHMARKS, DEMO_FARE_RULES, DEMO_SCAM_GUIDES } from '../constants';
import {
  deleteMyPendingReport,
  fetchCurrencyRates,
  fetchFairPriceBenchmarks,
  fetchTouristScamGuides,
  fetchTransportFareRules,
  listMyCommunityReports,
  submitCommunityPriceReport,
} from '../services/fairPriceService';

const FairPriceContext = createContext(null);

export function FairPriceProvider({ children }) {
  const { session, isAuthenticated } = useAuth();

  const [benchmarks, setBenchmarks] = useState([]);
  const [fareRules, setFareRules] = useState([]);
  const [scamGuides, setScamGuides] = useState([]);
  const [rates, setRates] = useState([]);
  const [myReports, setMyReports] = useState([]);

  const [dataMode, setDataMode] = useState('loading'); // 'supabase' | 'demo_fallback'
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadNotice, setLoadNotice] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const canPersistReports = Boolean(config.isSupabaseConfigured && isAuthenticated && session?.accessToken);

  const clearFeedback = useCallback(() => {
    setActionError(null);
    setActionSuccess(null);
  }, []);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setLoadNotice(null);

    if (!config.isSupabaseConfigured) {
      setBenchmarks(DEMO_BENCHMARKS);
      setFareRules(DEMO_FARE_RULES);
      setScamGuides(DEMO_SCAM_GUIDES);
      setRates([]);
      setMyReports([]);
      setDataMode('demo_fallback');
      setLoadNotice('Supabase is not configured. Showing clearly labelled local DEMO DATA reference records.');
      setIsLoading(false);
      return;
    }

    try {
      const [benchRows, ruleRows, scamRows, rateRows] = await Promise.all([
        fetchFairPriceBenchmarks().catch(() => null),
        fetchTransportFareRules().catch(() => null),
        fetchTouristScamGuides().catch(() => null),
        fetchCurrencyRates().catch(() => []),
      ]);

      const usingFallback =
        !benchRows || !ruleRows || !scamRows || (benchRows.length === 0 && ruleRows.length === 0 && scamRows.length === 0);

      if (usingFallback) {
        setBenchmarks(DEMO_BENCHMARKS);
        setFareRules(DEMO_FARE_RULES);
        setScamGuides(DEMO_SCAM_GUIDES);
        setDataMode('demo_fallback');
        setLoadNotice(
          'Live Fair Price Guide tables are not seeded or migrated yet. Displaying clearly labelled local DEMO DATA records.'
        );
      } else {
        setBenchmarks(benchRows);
        setFareRules(ruleRows);
        setScamGuides(scamRows);
        setDataMode('supabase');
      }

      setRates(Array.isArray(rateRows) ? rateRows : []);

      if (isAuthenticated && session?.accessToken) {
        const reports = await listMyCommunityReports(session).catch(() => []);
        setMyReports(reports);
      } else {
        setMyReports([]);
      }
    } catch (err) {
      setBenchmarks(DEMO_BENCHMARKS);
      setFareRules(DEMO_FARE_RULES);
      setScamGuides(DEMO_SCAM_GUIDES);
      setDataMode('demo_fallback');
      setLoadNotice(err.message || 'Falling back to local DEMO DATA reference records.');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, session?.accessToken]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const submitReport = useCallback(
    async (input) => {
      clearFeedback();
      if (!canPersistReports) {
        const msg = 'Sign in with Supabase configured to submit community price reports.';
        setActionError(msg);
        throw new Error(msg);
      }

      setIsSubmitting(true);
      try {
        const saved = await submitCommunityPriceReport(session, input);
        setMyReports((prev) => [saved, ...prev]);
        setActionSuccess('Report submitted for moderation. Community submissions remain unverified until reviewed.');
        return saved;
      } catch (err) {
        setActionError(err.message || 'Could not submit report.');
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [canPersistReports, clearFeedback, session]
  );

  const deleteReport = useCallback(
    async (reportId) => {
      clearFeedback();
      if (!canPersistReports) {
        setActionError('Sign in with Supabase configured to manage your reports.');
        return false;
      }

      setIsSubmitting(true);
      try {
        await deleteMyPendingReport(session, reportId);
        setMyReports((prev) => prev.filter((r) => r.id !== reportId));
        setActionSuccess('Pending report deleted.');
        return true;
      } catch (err) {
        setActionError(err.message || 'Could not delete report.');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [canPersistReports, clearFeedback, session]
  );

  const value = useMemo(
    () => ({
      benchmarks,
      fareRules,
      scamGuides,
      rates,
      myReports,
      dataMode,
      isUsingDemoData: dataMode === 'demo_fallback',
      isLoading,
      isSubmitting,
      loadNotice,
      actionError,
      actionSuccess,
      canPersistReports,
      isAuthenticated,
      isSupabaseConfigured: config.isSupabaseConfigured,
      clearFeedback,
      reloadAll: loadAll,
      submitReport,
      deleteReport,
    }),
    [
      benchmarks,
      fareRules,
      scamGuides,
      rates,
      myReports,
      dataMode,
      isLoading,
      isSubmitting,
      loadNotice,
      actionError,
      actionSuccess,
      canPersistReports,
      isAuthenticated,
      clearFeedback,
      loadAll,
      submitReport,
      deleteReport,
    ]
  );

  return <FairPriceContext.Provider value={value}>{children}</FairPriceContext.Provider>;
}

export function useFairPrice() {
  const ctx = useContext(FairPriceContext);
  if (!ctx) {
    throw new Error('useFairPrice must be used within a FairPriceProvider.');
  }
  return ctx;
}
