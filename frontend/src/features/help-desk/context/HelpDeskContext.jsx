import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { config } from '../../../services/config';
import {
  appendIncidentActivity,
  createDocumentSignedUrl,
  createPersonalContactRemote,
  createTravelIncident,
  deletePersonalContactRemote,
  deleteTravelDocument,
  fetchEmergencyContacts,
  listIncidentActivity,
  listMyDocuments,
  listMyIncidents,
  listPersonalContactsRemote,
  listSavedTrips,
  updatePersonalContactRemote,
  updateTravelIncident,
  uploadTravelDocument,
} from '../services/helpDeskService';
import {
  BUNDLED_EMERGENCY_DIRECTORY,
  mergeEmergencyContacts,
} from '../utils/emergencyDirectory';
import {
  clearPersonalContacts,
  normalizePrimaryContact,
  readPersonalContacts,
  sanitizeContactRecord,
  validatePersonalContact,
  writePersonalContacts,
} from '../utils/personalContacts';
import {
  createQueuedSupportCase,
  enqueueSupportCase,
  generateIdempotencyKey,
  processSupportQueue,
  readSupportQueue,
  writeSupportQueue,
} from '../utils/supportQueue';
import {
  INITIAL_DIAGNOSTICS,
  inspectServiceWorkerAndCache,
  logSafeOperationalEvent,
} from '../utils/diagnostics';

const HelpDeskContext = createContext(null);

function isRemoteUuid(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
}

export function HelpDeskProvider({ children }) {
  const { session, isAuthenticated } = useAuth();
  const currentUserId = session?.user?.id || null;

  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const canPersist = Boolean(
    config.isSupabaseConfigured && isAuthenticated && session?.accessToken && isOnline
  );

  // Always start with bundled verified emergency numbers so SOS works immediately offline.
  const [contacts, setContacts] = useState(() => [...BUNDLED_EMERGENCY_DIRECTORY]);
  const [remoteContactsCount, setRemoteContactsCount] = useState(0);
  const [personalContacts, setPersonalContacts] = useState(() => readPersonalContacts(currentUserId));
  const [queuedCases, setQueuedCases] = useState(() => readSupportQueue(currentUserId));

  const [incidents, setIncidents] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [trips, setTrips] = useState([]);
  const [activityByIncident, setActivityByIncident] = useState({});

  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [isSyncingQueue, setIsSyncingQueue] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const [diagnostics, setDiagnostics] = useState(() => ({
    ...INITIAL_DIAGNOSTICS,
    isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
  }));

  const prevUserIdRef = useRef(currentUserId);
  const syncInFlightRef = useRef(false);

  // Isolate personal contacts and queued cases when switching accounts or signing out.
  useEffect(() => {
    if (prevUserIdRef.current !== currentUserId) {
      if (prevUserIdRef.current) {
        // Clear previous user's sensitive local cache only if explicitly switching away from an account.
        clearPersonalContacts(prevUserIdRef.current);
      }
      setPersonalContacts(readPersonalContacts(currentUserId));
      setQueuedCases(readSupportQueue(currentUserId));
      setIncidents([]);
      setDocuments([]);
      setTrips([]);
      setActivityByIncident({});
      prevUserIdRef.current = currentUserId;
    }
  }, [currentUserId]);

  // Persist personal contacts locally for offline emergency access.
  useEffect(() => {
    writePersonalContacts(personalContacts, currentUserId);
  }, [personalContacts, currentUserId]);

  // Persist pending support-case queue locally per user.
  useEffect(() => {
    writeSupportQueue(queuedCases, currentUserId);
    setDiagnostics((prev) => ({
      ...prev,
      pendingQueueCount: queuedCases.filter((c) => c.sync_status === 'pending' || c.sync_status === 'syncing').length,
      failedQueueCount: queuedCases.filter((c) => c.sync_status === 'failed').length,
    }));
  }, [queuedCases, currentUserId]);

  // Monitor browser online/offline transitions.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOnline = () => {
      setIsOnline(true);
      setDiagnostics((prev) => ({ ...prev, isOnline: true }));
      logSafeOperationalEvent('network_online');
    };
    const handleOffline = () => {
      setIsOnline(false);
      setDiagnostics((prev) => ({ ...prev, isOnline: false, lastApiStatus: 'offline' }));
      logSafeOperationalEvent('network_offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Inspect Service Worker and cache status safely.
  const refreshDiagnostics = useCallback(async () => {
    const swInfo = await inspectServiceWorkerAndCache();
    setDiagnostics((prev) => ({
      ...prev,
      isOnline: typeof navigator === 'undefined' ? prev.isOnline : navigator.onLine,
      ...swInfo,
    }));
  }, []);

  useEffect(() => {
    refreshDiagnostics();
    if (typeof window === 'undefined') return undefined;
    const onSwUpdate = () =>
      setDiagnostics((prev) => ({ ...prev, swState: 'update_available' }));
    const onSwError = (event) =>
      setDiagnostics((prev) => ({
        ...prev,
        swState: 'error',
        swError: event?.detail?.message || 'Service worker registration error.',
      }));
    window.addEventListener('safargo:sw-update-available', onSwUpdate);
    window.addEventListener('safargo:sw-error', onSwError);
    return () => {
      window.removeEventListener('safargo:sw-update-available', onSwUpdate);
      window.removeEventListener('safargo:sw-error', onSwError);
    };
  }, [refreshDiagnostics]);

  const clearFeedback = useCallback(() => {
    setActionError(null);
    setActionSuccess(null);
  }, []);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    if (!config.isSupabaseConfigured || !isOnline) {
      setContacts([...BUNDLED_EMERGENCY_DIRECTORY]);
      setDiagnostics((prev) => ({
        ...prev,
        lastApiStatus: !isOnline ? 'offline' : 'idle',
      }));
      setIsLoading(false);
      return;
    }

    try {
      let hadError = false;
      const contactRows = await fetchEmergencyContacts().catch(() => {
        hadError = true;
        return [];
      });
      setRemoteContactsCount(contactRows.length);
      setContacts(mergeEmergencyContacts(contactRows, BUNDLED_EMERGENCY_DIRECTORY));

      if (isAuthenticated && session?.accessToken) {
        const [incRes, docRes, tripRes, pcRes] = await Promise.allSettled([
          listMyIncidents(session),
          listMyDocuments(session),
          listSavedTrips(session),
          listPersonalContactsRemote(session),
        ]);

        if (incRes.status === 'fulfilled') setIncidents(incRes.value);
        else hadError = true;

        if (docRes.status === 'fulfilled') setDocuments(docRes.value);
        else hadError = true;

        if (tripRes.status === 'fulfilled') setTrips(tripRes.value);

        if (pcRes.status === 'fulfilled' && Array.isArray(pcRes.value) && pcRes.value.length > 0) {
          setPersonalContacts((prev) => {
            const remote = pcRes.value
              .map((row) => sanitizeContactRecord({ ...row, _syncState: 'synced' }))
              .filter(Boolean);
            const localUnsynced = prev.filter((c) => c._syncState !== 'synced' && !isRemoteUuid(c.id));
            return normalizePrimaryContact([...remote, ...localUnsynced]);
          });
        }
      } else {
        setIncidents([]);
        setDocuments([]);
        setTrips([]);
      }

      setDiagnostics((prev) => ({
        ...prev,
        lastApiStatus: hadError ? 'degraded' : 'ok',
        lastSyncAt: new Date().toISOString(),
      }));
    } catch (err) {
      setDiagnostics((prev) => ({ ...prev, lastApiStatus: 'error' }));
      setActionError(err?.message || 'Could not reach support services. Offline emergency numbers remain available.');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, isOnline, session]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const syncPendingCases = useCallback(
    async ({ forceRetry = false } = {}) => {
      if (syncInFlightRef.current) return { syncedCount: 0, failedCount: 0 };
      if (!canPersist) return { syncedCount: 0, failedCount: 0 };
      const pending = queuedCases.filter(
        (c) => c.sync_status === 'pending' || (forceRetry && c.sync_status === 'failed')
      );
      if (pending.length === 0) return { syncedCount: 0, failedCount: 0 };

      syncInFlightRef.current = true;
      setIsSyncingQueue(true);
      try {
        const result = await processSupportQueue(queuedCases, {
          forceRetry,
          submit: async (item) => {
            const saved = await createTravelIncident(session, {
              ...item.payload,
              client_request_id: item.client_request_id,
            });
            setIncidents((prev) =>
              prev.some((i) => i.id === saved.id) ? prev : [saved, ...prev]
            );
            return saved;
          },
        });
        setQueuedCases(result.items);
        if (result.authError) {
          setActionError(result.authError);
        } else if (result.syncedCount > 0) {
          setActionSuccess(
            `Synchronized ${result.syncedCount} pending support case(s) to your Supabase account.`
          );
          setDiagnostics((prev) => ({ ...prev, lastSyncAt: new Date().toISOString(), lastApiStatus: 'ok' }));
        } else if (result.failedCount > 0) {
          setActionError(
            `${result.failedCount} queued case(s) failed to sync. You can retry when your connection stabilizes.`
          );
        }
        return { syncedCount: result.syncedCount, failedCount: result.failedCount };
      } finally {
        syncInFlightRef.current = false;
        setIsSyncingQueue(false);
      }
    },
    [canPersist, queuedCases, session]
  );

  // Automatically attempt to flush pending queue when connectivity + auth return.
  useEffect(() => {
    if (canPersist && queuedCases.some((c) => c.sync_status === 'pending')) {
      syncPendingCases();
    }
  }, [canPersist]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitIncident = useCallback(
    async (input) => {
      clearFeedback();
      const clientRequestId = input.client_request_id || generateIdempotencyKey();

      // Offline or unauthenticated fallback: queue locally for non-emergency support cases.
      if (!canPersist) {
        if (config.isSupabaseConfigured && !isAuthenticated) {
          const msg = 'Sign in with your account to submit or queue a private support case.';
          setActionError(msg);
          throw new Error(msg);
        }
        const queued = createQueuedSupportCase(
          {
            trip_id: input.trip_id || input.tripId || null,
            category: input.category,
            title: input.title,
            description: input.description,
            country: input.country,
            city: input.city || '',
            incident_date: input.incident_date || input.incidentDate,
            severity: input.severity || 'medium',
            preferred_contact_method: input.preferred_contact_method || input.preferredContactMethod || 'email',
            attachment_document_id: input.attachment_document_id || null,
          },
          currentUserId,
          clientRequestId
        );
        setQueuedCases((prev) => enqueueSupportCase(prev, queued));
        setActionSuccess(
          'Saved locally as PENDING SYNC. It has NOT been submitted to the server yet and will retry automatically when you are online and signed in.'
        );
        return { queued: true, client_request_id: queued.client_request_id };
      }

      setIsMutating(true);
      try {
        const created = await createTravelIncident(session, {
          ...input,
          client_request_id: clientRequestId,
        });
        setIncidents((prev) =>
          prev.some((i) => i.id === created.id) ? prev : [created, ...prev]
        );
        // Best-effort append-only activity record.
        appendIncidentActivity(session, created.id, {
          action: 'created',
          summary: `Support case logged (${created.severity})`,
        }).catch(() => {});
        setActionSuccess(
          'Support case saved to your account. Reminder: submitting a case does not dispatch emergency services.'
        );
        return { queued: false, incident: created };
      } catch (err) {
        setActionError(err.message || 'Could not submit support case.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, currentUserId, isAuthenticated, session]
  );

  const loadIncidentActivity = useCallback(
    async (incidentId) => {
      if (!canPersist || !incidentId) return [];
      try {
        const rows = await listIncidentActivity(session, incidentId);
        setActivityByIncident((prev) => ({ ...prev, [incidentId]: rows }));
        return rows;
      } catch {
        return [];
      }
    },
    [canPersist, session]
  );

  const appendIncidentUpdate = useCallback(
    async (incidentId, patch) => {
      clearFeedback();
      if (!canPersist) {
        const msg = 'Sign in online to update support case logs.';
        setActionError(msg);
        throw new Error(msg);
      }
      setIsMutating(true);
      try {
        const updated = await updateTravelIncident(session, incidentId, patch);
        setIncidents((prev) => prev.map((i) => (i.id === incidentId ? updated : i)));
        const action = patch.status ? 'status_changed' : 'note_added';
        const summary = patch.status
          ? `Case status changed to ${patch.status}`
          : 'Updated case notes';
        appendIncidentActivity(session, incidentId, { action, summary })
          .then((entry) => {
            if (entry) {
              setActivityByIncident((prev) => ({
                ...prev,
                [incidentId]: [entry, ...(prev[incidentId] || [])],
              }));
            }
          })
          .catch(() => {});
        setActionSuccess('Support case updated.');
        return updated;
      } catch (err) {
        setActionError(err.message || 'Could not update support case.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const savePersonalContact = useCallback(
    async (input, editId = null) => {
      clearFeedback();
      const errs = validatePersonalContact(input);
      if (Object.keys(errs).length > 0) {
        const msg = Object.values(errs)[0];
        setActionError(msg);
        throw new Error(msg);
      }
      const now = new Date().toISOString();
      const cleanRecord = sanitizeContactRecord({
        ...input,
        id: editId || `pc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        updated_at: now,
        _syncState: 'local_only',
      });
      if (!cleanRecord) throw new Error('Invalid contact details.');

      const applyLocal = (record) => {
        setPersonalContacts((prev) => {
          const base = record.is_primary ? prev.map((c) => ({ ...c, is_primary: false })) : prev;
          const next = editId
            ? base.map((c) => (c.id === editId ? { ...c, ...record, id: editId } : c))
            : [record, ...base];
          return normalizePrimaryContact(next);
        });
      };

      if (!canPersist) {
        applyLocal(cleanRecord);
        setActionSuccess(
          editId
            ? 'Updated emergency contact locally (available offline).'
            : 'Added emergency contact locally (available offline).'
        );
        return cleanRecord;
      }

      try {
        const remote =
          editId && isRemoteUuid(editId)
            ? await updatePersonalContactRemote(session, editId, cleanRecord)
            : await createPersonalContactRemote(session, cleanRecord);
        const synced = sanitizeContactRecord({ ...remote, _syncState: 'synced' }) || {
          ...cleanRecord,
          _syncState: 'synced',
        };
        applyLocal(synced);
        setActionSuccess(
          editId
            ? 'Updated emergency contact and synced to your account.'
            : 'Added emergency contact and synced to your account.'
        );
        return synced;
      } catch {
        applyLocal(cleanRecord);
        setActionSuccess(
          'Saved emergency contact locally for offline access (cloud sync will retry next refresh).'
        );
        return cleanRecord;
      }
    },
    [canPersist, clearFeedback, session]
  );

  const deletePersonalContact = useCallback(
    async (contactId) => {
      clearFeedback();
      setPersonalContacts((prev) => prev.filter((c) => c.id !== contactId));
      if (canPersist && isRemoteUuid(contactId)) {
        try {
          await deletePersonalContactRemote(session, contactId);
        } catch (err) {
          setActionError(err?.message || 'Removed locally, but could not remove from cloud yet.');
          return;
        }
      }
      setActionSuccess('Personal emergency contact removed.');
    },
    [canPersist, clearFeedback, session]
  );

  const setPrimaryPersonalContact = useCallback(
    async (contactId) => {
      clearFeedback();
      const target = personalContacts.find((c) => c.id === contactId);
      if (!target) return;
      setPersonalContacts((prev) =>
        prev.map((c) => ({ ...c, is_primary: c.id === contactId }))
      );
      if (canPersist && isRemoteUuid(contactId)) {
        updatePersonalContactRemote(session, contactId, { is_primary: true }).catch(() => {});
      }
      setActionSuccess(`Set "${target.name}" as your primary emergency contact.`);
    },
    [canPersist, clearFeedback, personalContacts, session]
  );

  const importPersonalContacts = useCallback(
    (importedList) => {
      if (!Array.isArray(importedList) || importedList.length === 0) return;
      setPersonalContacts((prev) => {
        const seen = new Set(prev.map((c) => `${c.name.toLowerCase()}::${c.phone_number.replace(/\D/g, '')}`));
        const additions = importedList.filter(
          (c) => !seen.has(`${c.name.toLowerCase()}::${c.phone_number.replace(/\D/g, '')}`)
        );
        return normalizePrimaryContact([...prev, ...additions]);
      });
      setActionSuccess(`Imported ${importedList.length} contact(s) into your offline emergency list.`);
    },
    []
  );

  const uploadDocument = useCallback(
    async (payload) => {
      clearFeedback();
      if (!canPersist) {
        const msg = 'Secure document upload requires Supabase configuration and an authenticated online session.';
        setActionError(msg);
        throw new Error(msg);
      }
      setIsMutating(true);
      try {
        const created = await uploadTravelDocument(session, payload);
        setDocuments((prev) => [created, ...prev]);
        setActionSuccess(`Uploaded "${created.document_name}" to your private vault.`);
        return created;
      } catch (err) {
        setActionError(err.message || 'Could not upload document.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const getSignedDownloadUrl = useCallback(
    async (storagePath) => {
      clearFeedback();
      if (!canPersist) {
        throw new Error('Sign in online with Supabase configured to access private documents.');
      }
      return await createDocumentSignedUrl(session, storagePath, { expiresInSeconds: 60 });
    },
    [canPersist, clearFeedback, session]
  );

  const removeDocument = useCallback(
    async (docRecord) => {
      clearFeedback();
      if (!canPersist) {
        setActionError('Sign in online with Supabase configured to delete documents.');
        return false;
      }
      setIsMutating(true);
      try {
        await deleteTravelDocument(session, docRecord);
        setDocuments((prev) => prev.filter((d) => d.id !== docRecord.id));
        setActionSuccess(`Deleted "${docRecord.document_name}".`);
        return true;
      } catch (err) {
        setActionError(err.message || 'Could not delete document.');
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const primaryPersonalContact = useMemo(
    () => personalContacts.find((c) => c.is_primary) || personalContacts[0] || null,
    [personalContacts]
  );

  const value = useMemo(
    () => ({
      contacts,
      remoteContactsCount,
      personalContacts,
      primaryPersonalContact,
      queuedCases,
      incidents,
      documents,
      trips,
      activityByIncident,
      diagnostics,
      canPersist,
      isOnline,
      isAuthenticated,
      isSupabaseConfigured: config.isSupabaseConfigured,
      isLoading,
      isMutating,
      isSyncingQueue,
      actionError,
      actionSuccess,
      clearFeedback,
      reloadAll: loadAll,
      refreshDiagnostics,
      syncPendingCases,
      submitIncident,
      loadIncidentActivity,
      appendIncidentUpdate,
      savePersonalContact,
      deletePersonalContact,
      setPrimaryPersonalContact,
      importPersonalContacts,
      uploadDocument,
      getSignedDownloadUrl,
      removeDocument,
    }),
    [
      contacts,
      remoteContactsCount,
      personalContacts,
      primaryPersonalContact,
      queuedCases,
      incidents,
      documents,
      trips,
      activityByIncident,
      diagnostics,
      canPersist,
      isOnline,
      isAuthenticated,
      isLoading,
      isMutating,
      isSyncingQueue,
      actionError,
      actionSuccess,
      clearFeedback,
      loadAll,
      refreshDiagnostics,
      syncPendingCases,
      submitIncident,
      loadIncidentActivity,
      appendIncidentUpdate,
      savePersonalContact,
      deletePersonalContact,
      setPrimaryPersonalContact,
      importPersonalContacts,
      uploadDocument,
      getSignedDownloadUrl,
      removeDocument,
    ]
  );

  return <HelpDeskContext.Provider value={value}>{children}</HelpDeskContext.Provider>;
}

export function useHelpDesk() {
  const ctx = useContext(HelpDeskContext);
  if (!ctx) {
    throw new Error('useHelpDesk must be used within a HelpDeskProvider.');
  }
  return ctx;
}
