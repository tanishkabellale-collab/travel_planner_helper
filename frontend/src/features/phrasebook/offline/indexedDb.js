const DB_NAME = 'thp_phrasebook_db';
const DB_VERSION = 2;

const STORES = {
  PACKS: 'packs',
  FAVORITES: 'favorites',
  COLLECTIONS: 'collections',
  RECENT: 'recent',
  SYNC_QUEUE: 'syncQueue',
};

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.PACKS)) {
        db.createObjectStore(STORES.PACKS, { keyPath: 'languageCode' });
      }
      if (!db.objectStoreNames.contains(STORES.FAVORITES)) {
        db.createObjectStore(STORES.FAVORITES, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.COLLECTIONS)) {
        db.createObjectStore(STORES.COLLECTIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.RECENT)) {
        db.createObjectStore(STORES.RECENT, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORES.SYNC_QUEUE)) {
        db.createObjectStore(STORES.SYNC_QUEUE, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB.'));
  });
}

async function withStore(storeName, mode, operation) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = operation(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function saveOfflinePack(pack) {
  const record = {
    languageCode: pack.language.code,
    language: pack.language,
    packVersion: pack.pack_version || pack.packVersion || '1.0.0',
    phraseCount: pack.phrase_count ?? pack.phrases?.length ?? 0,
    phrases: pack.phrases || [],
    downloadedAt: new Date().toISOString(),
  };
  await withStore(STORES.PACKS, 'readwrite', (store) => store.put(record));
  return record;
}

export async function getOfflinePack(languageCode) {
  return withStore(STORES.PACKS, 'readonly', (store) => store.get(languageCode));
}

export async function listOfflinePacks() {
  return withStore(STORES.PACKS, 'readonly', (store) => store.getAll());
}

export async function deleteOfflinePack(languageCode) {
  return withStore(STORES.PACKS, 'readwrite', (store) => store.delete(languageCode));
}

export async function listLocalFavorites() {
  return withStore(STORES.FAVORITES, 'readonly', (store) => store.getAll());
}

export async function saveLocalFavorite(phrase, languageCode) {
  const key = `${phrase.id}:${languageCode}`;
  const record = {
    key,
    phrase_id: phrase.id,
    language_code: languageCode,
    phrase,
    created_at: new Date().toISOString(),
  };
  await withStore(STORES.FAVORITES, 'readwrite', (store) => store.put(record));
  return record;
}

export async function removeLocalFavorite(phraseId, languageCode) {
  const key = `${phraseId}:${languageCode}`;
  return withStore(STORES.FAVORITES, 'readwrite', (store) => store.delete(key));
}

export async function listLocalCollections() {
  const all = await withStore(STORES.COLLECTIONS, 'readonly', (store) => store.getAll());
  return all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function saveLocalCollection(collection) {
  const items = collection.items || [];
  const record = {
    ...collection,
    id: collection.id || `local-${Date.now()}`,
    items,
    phrase_ids: items.map((item) => item.phrase.id),
    phrase_count: items.length,
    created_at: collection.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  await withStore(STORES.COLLECTIONS, 'readwrite', (store) => store.put(record));
  return record;
}

export async function addPhraseToLocalCollection(collectionId, phrase, languageCode) {
  const existing = await withStore(STORES.COLLECTIONS, 'readonly', (store) => store.get(collectionId));
  if (!existing) return null;

  const items = existing.items || [];
  const alreadyExists = items.some(
    (entry) => entry.phrase.id === phrase.id && entry.language_code === languageCode
  );
  const nextItems = alreadyExists
    ? items
    : [...items, { phrase, language_code: languageCode, added_at: new Date().toISOString() }];

  return saveLocalCollection({ ...existing, items: nextItems });
}

export async function removePhraseFromLocalCollection(collectionId, phraseId, languageCode) {
  const existing = await withStore(STORES.COLLECTIONS, 'readonly', (store) => store.get(collectionId));
  if (!existing) return null;

  const nextItems = (existing.items || []).filter(
    (entry) => !(entry.phrase.id === phraseId && entry.language_code === languageCode)
  );
  return saveLocalCollection({ ...existing, items: nextItems });
}

export async function deleteLocalCollection(collectionId) {
  return withStore(STORES.COLLECTIONS, 'readwrite', (store) => store.delete(collectionId));
}

export async function listLocalRecent() {
  const all = await withStore(STORES.RECENT, 'readonly', (store) => store.getAll());
  return all.sort((a, b) => new Date(b.used_at) - new Date(a.used_at)).slice(0, 20);
}

export async function recordLocalRecent(phrase, languageCode, context = null) {
  const key = `${phrase.id}:${languageCode}`;
  const existing = await withStore(STORES.RECENT, 'readonly', (store) => store.get(key));
  const record = {
    key,
    phrase_id: phrase.id,
    language_code: languageCode,
    context,
    use_count: (existing?.use_count || 0) + 1,
    used_at: new Date().toISOString(),
    phrase,
  };
  await withStore(STORES.RECENT, 'readwrite', (store) => store.put(record));
  return record;
}

export async function enqueueSyncMutation(type, payload) {
  const entry = {
    type,
    payload,
    createdAt: new Date().toISOString(),
  };
  return withStore(STORES.SYNC_QUEUE, 'readwrite', (store) => store.add(entry));
}

export async function listPendingSyncMutations() {
  const all = await withStore(STORES.SYNC_QUEUE, 'readonly', (store) => store.getAll());
  return all.sort((a, b) => a.id - b.id);
}

export async function removeSyncMutation(id) {
  return withStore(STORES.SYNC_QUEUE, 'readwrite', (store) => store.delete(id));
}
