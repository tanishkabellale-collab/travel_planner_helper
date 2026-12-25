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
  getOfflinePack,
  listLocalCollections,
  listLocalFavorites,
  listOfflinePacks,
  recordLocalRecent,
  removeLocalFavorite,
  saveLocalFavorite,
} from '../offline/indexedDb';
import { useSpeech } from './useSpeech';

const LANG_STORAGE_KEY = 'thp_phrasebook_lang';

export function usePhrasebookState() {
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

  const { speakingId, speechNotice, setSpeechNotice, speak: rawSpeak, stop } = useSpeech();

  const setSelectedLanguage = useCallback((code) => {
    setSelectedLanguageState(code);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, code);
    } catch {
      // Ignore storage write errors.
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
    listLocalFavorites()
      .then((rows) => {
        setFavoriteKeys(new Set(rows.map((r) => `${r.phrase_id}:${r.language_code}`)));
      })
      .catch(() => {});
    refreshCollections();
  }, [refreshCollections]);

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
      const token = localStorage.getItem('thp_access_token');
      if (token) {
        recordRecentPhrase(token, {
          phrase_id: phrase.id,
          language_code: selectedLanguage,
          context,
        }).catch(() => {});
      }
    },
    [selectedLanguage]
  );

  const toggleFavorite = useCallback(
    async (phrase) => {
      const key = `${phrase.id}:${selectedLanguage}`;
      const isFav = favoriteKeys.has(key);
      const token = localStorage.getItem('thp_access_token');

      setFavoriteKeys((prev) => {
        const next = new Set(prev);
        if (isFav) next.delete(key);
        else next.add(key);
        return next;
      });

      try {
        if (isFav) {
          await removeLocalFavorite(phrase.id, selectedLanguage);
          if (token) await removeFavorite(token, phrase.id, selectedLanguage).catch(() => {});
        } else {
          await saveLocalFavorite(phrase, selectedLanguage);
          if (token) await addFavorite(token, phrase.id, selectedLanguage).catch(() => {});
        }
      } catch {
        // Keep local state consistent.
      }
    },
    [favoriteKeys, selectedLanguage]
  );

  const addToCollection = useCallback(
    async (collectionId, phrase) => {
      const updated = await addPhraseToLocalCollection(collectionId, phrase, selectedLanguage);
      if (updated) {
        await refreshCollections();
      }
      const token = localStorage.getItem('thp_access_token');
      if (token) {
        addPhraseToCollection(token, collectionId, phrase.id, selectedLanguage).catch(() => {});
      }
      return updated;
    },
    [refreshCollections, selectedLanguage]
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
    getOfflinePhrasesFallback,
  };
}
