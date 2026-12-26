import { useCallback, useEffect, useState } from 'react';
import {
  addFavorite,
  addPhraseToCollection,
  fetchLanguages,
  recordRecentPhrase,
  removeFavorite,
} from '../api';
import {
  addPhraseToLocalCollection,
  enqueueSyncMutation,
  getOfflinePack,
  listLocalCollections,
  listLocalFavorites,
  listOfflinePacks,
  listPendingSyncMutations,
  recordLocalRecent,
  removeLocalFavorite,
  saveLocalFavorite,
} from '../offline/indexedDb';
import { runFullSync } from '../offline/syncManager';
import { useAuth } from '../../../contexts/AuthContext';
import { useSpeech } from './useSpeech';

const LANG_STORAGE_KEY = 'thp_phrasebook_lang';

export function usePhrasebookState() {
  const { accessToken } = useAuth();
  const [selectedLanguage, setSelectedLanguageState] = useState(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) || 'ja';
    } catch {
      return 'ja';
    }
  });
  const [languages, setLanguages] = useState([]);
  const [favoriteKeys, setFavoriteKeys] = useState(() => new Set());
  const [collections, setCollections] = useState([]);
  const [showLocalPhrase, setShowLocalPhrase] = useState(null);
  const [apiNotice, setApiNotice] = useState('');
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const { speakingId, speechNotice, setSpeechNotice, speak: rawSpeak, stop } = useSpeech();

  const refreshPendingCount = useCallback(async () => {
    try {
      const items = await listPendingSyncMutations();
      setPendingSyncCount(items.length);
    } catch {
      setPendingSyncCount(0);
    }
  }, []);

  const refreshFavorites = useCallback(async () => {
    try {
      const rows = await listLocalFavorites();
      setFavoriteKeys(new Set(rows.map((r) => `${r.phrase_id}:${r.language_code}`)));
    } catch {
      // Ignore IndexedDB failures.
    }
  }, []);

  const refreshCollections = useCallback(async () => {
    try {
      const rows = await listLocalCollections();
      setCollections(rows);
    } catch {
      setCollections([]);
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
    setIsSyncing(true);
    try {
      const summary = await runFullSync(accessToken);
      await refreshFavorites();
      await refreshPendingCount();
      return summary;
    } finally {
      setIsSyncing(false);
    }
  }, [accessToken, refreshFavorites, refreshPendingCount]);

  const setSelectedLanguage = useCallback((code) => {
    setSelectedLanguageState(code);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, code);
    } catch {
      // Ignore storage write errors.
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetchLanguages('', controller.signal);
        setLanguages(res.languages || []);
        setApiNotice('');
      } catch (err) {
        if (err.name === 'AbortError') return;
        try {
          const packs = await listOfflinePacks();
          if (packs.length > 0) {
            setLanguages(packs.map((p) => p.language));
            setApiNotice('Offline mode: showing languages from your downloaded packs.');
          } else {
            setApiNotice(err.message || 'Backend API is not connected yet.');
          }
        } catch {
          setApiNotice(err.message || 'Backend API is not connected yet.');
        }
      }
    }
    load();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    refreshFavorites();
    refreshCollections();
    refreshPendingCount();
  }, [refreshFavorites, refreshCollections, refreshPendingCount]);

  // Synchronize pending offline changes & refresh packs when connectivity returns or user signs in.
  useEffect(() => {
    function handleReconnect() {
      syncNow();
    }
    window.addEventListener('online', handleReconnect);
    if (accessToken && (typeof navigator === 'undefined' || navigator.onLine)) {
      syncNow();
    }
    return () => window.removeEventListener('online', handleReconnect);
  }, [accessToken, syncNow]);

  const speak = useCallback(
    (phrase, translation) => {
      const langMeta = languages.find(
        (l) => l.code === (translation?.language_code || selectedLanguage)
      );
      rawSpeak({
        id: phrase.id,
        translatedText: translation?.translated_text || phrase.english_text,
        speechLang: langMeta?.speech_lang || 'en-US',
        languageName: langMeta?.name || selectedLanguage,
      });
    },
    [languages, rawSpeak, selectedLanguage]
  );

  const openShowLocal = useCallback(
    async (phrase, context = null) => {
      setShowLocalPhrase(phrase);
      try {
        await recordLocalRecent(phrase, selectedLanguage, context);
      } catch {
        // Ignore IndexedDB errors.
      }
      if (accessToken) {
        try {
          await recordRecentPhrase(accessToken, {
            phrase_id: phrase.id,
            language_code: selectedLanguage,
            context,
          });
        } catch {
          await enqueueSyncMutation('recent:record', {
            phraseId: phrase.id,
            languageCode: selectedLanguage,
            context,
          }).catch(() => {});
          refreshPendingCount();
        }
      }
    },
    [accessToken, refreshPendingCount, selectedLanguage]
  );

  const toggleFavorite = useCallback(
    async (phrase) => {
      const key = `${phrase.id}:${selectedLanguage}`;
      const isFav = favoriteKeys.has(key);

      setFavoriteKeys((prev) => {
        const next = new Set(prev);
        if (isFav) next.delete(key);
        else next.add(key);
        return next;
      });

      try {
        if (isFav) {
          await removeLocalFavorite(phrase.id, selectedLanguage);
        } else {
          await saveLocalFavorite(phrase, selectedLanguage);
        }
      } catch {
        // Keep UI responsive.
      }

      if (accessToken) {
        try {
          if (isFav) {
            await removeFavorite(accessToken, phrase.id, selectedLanguage);
          } else {
            await addFavorite(accessToken, phrase.id, selectedLanguage);
          }
        } catch {
          await enqueueSyncMutation(isFav ? 'favorite:remove' : 'favorite:add', {
            phraseId: phrase.id,
            languageCode: selectedLanguage,
          }).catch(() => {});
          refreshPendingCount();
        }
      }
    },
    [accessToken, favoriteKeys, refreshPendingCount, selectedLanguage]
  );

  const addToCollection = useCallback(
    async (collectionId, phrase) => {
      const updated = await addPhraseToLocalCollection(collectionId, phrase, selectedLanguage);
      if (updated) {
        await refreshCollections();
      }
      if (accessToken) {
        addPhraseToCollection(accessToken, collectionId, phrase.id, selectedLanguage).catch(
          () => {}
        );
      }
      return updated;
    },
    [accessToken, refreshCollections, selectedLanguage]
  );

  const getOfflinePhrasesFallback = useCallback(async () => {
    try {
      const pack = await getOfflinePack(selectedLanguage);
      return pack?.phrases || [];
    } catch {
      return [];
    }
  }, [selectedLanguage]);

  return {
    selectedLanguage,
    setSelectedLanguage,
    languages,
    favoriteKeys,
    toggleFavorite,
    collections,
    refreshCollections,
    addToCollection,
    showLocalPhrase,
    setShowLocalPhrase,
    openShowLocal,
    speakingId,
    speechNotice,
    setSpeechNotice,
    speak,
    stop,
    apiNotice,
    pendingSyncCount,
    isSyncing,
    syncNow,
    getOfflinePhrasesFallback,
  };
}
