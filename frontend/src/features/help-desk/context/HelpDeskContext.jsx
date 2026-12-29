import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { config } from '../../../services/config';
import {
  createDocumentSignedUrl,
  createTravelIncident,
  deleteTravelDocument,
  fetchEmergencyContacts,
  listMyDocuments,
  listMyIncidents,
  listSavedTrips,
  updateTravelIncident,
  uploadTravelDocument,
} from '../services/helpDeskService';

const HelpDeskContext = createContext(null);

export function HelpDeskProvider({ children }) {
  const { session, isAuthenticated } = useAuth();
  const canPersist = Boolean(config.isSupabaseConfigured && isAuthenticated && session?.accessToken);

  const [contacts, setContacts] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [trips, setTrips] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  const clearFeedback = useCallback(() => {
    setActionError(null);
    setActionSuccess(null);
  }, []);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    if (!config.isSupabaseConfigured) {
      setContacts([]);
      setIncidents([]);
      setDocuments([]);
      setTrips([]);
      setIsLoading(false);
      return;
    }

    try {
      const contactRows = await fetchEmergencyContacts().catch(() => []);
      setContacts(contactRows);

      if (isAuthenticated && session?.accessToken) {
        const [incRows, docRows, tripRows] = await Promise.all([
          listMyIncidents(session).catch(() => []),
          listMyDocuments(session).catch(() => []),
          listSavedTrips(session).catch(() => []),
        ]);
        setIncidents(incRows);
        setDocuments(docRows);
        setTrips(tripRows);
      } else {
        setIncidents([]);
        setDocuments([]);
        setTrips([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, session?.accessToken]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const submitIncident = useCallback(
    async (input) => {
      clearFeedback();
      if (!canPersist) {
        const msg = 'Sign in with Supabase configured to submit and persist an incident log.';
        setActionError(msg);
        throw new Error(msg);
      }
      setIsMutating(true);
      try {
        const created = await createTravelIncident(session, input);
        setIncidents((prev) => [created, ...prev]);
        setActionSuccess(
          'Incident log saved to your account. Reminder: submitting a log does not dispatch emergency services.'
        );
        return created;
      } catch (err) {
        setActionError(err.message || 'Could not submit incident.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const appendIncidentUpdate = useCallback(
    async (incidentId, patch) => {
      clearFeedback();
      if (!canPersist) {
        const msg = 'Sign in with Supabase configured to update incident logs.';
        setActionError(msg);
        throw new Error(msg);
      }
      setIsMutating(true);
      try {
        const updated = await updateTravelIncident(session, incidentId, patch);
        setIncidents((prev) => prev.map((i) => (i.id === incidentId ? updated : i)));
        setActionSuccess('Incident record updated.');
        return updated;
      } catch (err) {
        setActionError(err.message || 'Could not update incident.');
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [canPersist, clearFeedback, session]
  );

  const uploadDocument = useCallback(
    async (payload) => {
      clearFeedback();
      if (!canPersist) {
        const msg = 'Secure document upload requires Supabase configuration and an authenticated session.';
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
        throw new Error('Sign in with Supabase configured to access private documents.');
      }
      return await createDocumentSignedUrl(session, storagePath, { expiresInSeconds: 60 });
    },
    [canPersist, clearFeedback, session]
  );

  const removeDocument = useCallback(
    async (docRecord) => {
      clearFeedback();
      if (!canPersist) {
        setActionError('Sign in with Supabase configured to delete documents.');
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

  const value = useMemo(
    () => ({
      contacts,
      incidents,
      documents,
      trips,
      canPersist,
      isAuthenticated,
      isSupabaseConfigured: config.isSupabaseConfigured,
      isLoading,
      isMutating,
      actionError,
      actionSuccess,
      clearFeedback,
      reloadAll: loadAll,
      submitIncident,
      appendIncidentUpdate,
      uploadDocument,
      getSignedDownloadUrl,
      removeDocument,
    }),
    [
      contacts,
      incidents,
      documents,
      trips,
      canPersist,
      isAuthenticated,
      isLoading,
      isMutating,
      actionError,
      actionSuccess,
      clearFeedback,
      loadAll,
      submitIncident,
      appendIncidentUpdate,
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
