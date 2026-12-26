import {
  addFavorite,
  downloadLanguagePack,
  fetchFavorites,
  fetchRecentPhrases,
  recordRecentPhrase,
  removeFavorite,
  removeOfflinePackRecord,
  upsertOfflinePackRecord,
} from '../api';
import {
  listOfflinePacks,
  listPendingSyncMutations,
  recordLocalRecent,
  removeSyncMutation,
  saveLocalFavorite,
  saveOfflinePack,
} from './indexedDb';

async function dispatchMutation(token, item) {
  const { type, payload } = item;
  switch (type) {
    case 'favorite:add':
      return addFavorite(token, payload.phraseId, payload.languageCode);
    case 'favorite:remove':
      return removeFavorite(token, payload.phraseId, payload.languageCode);
    case 'recent:record':
      return recordRecentPhrase(token, {
        phrase_id: payload.phraseId,
        language_code: payload.languageCode,
        context: payload.context || null,
      });
    case 'pack:upsert':
      return upsertOfflinePackRecord(token, payload);
    case 'pack:remove':
      return removeOfflinePackRecord(token, payload.languageCode);
    default:
      return null;
  }
}

export async function flushSyncQueue(token) {
  if (!token) return { flushed: 0, remaining: 0 };
  const pending = await listPendingSyncMutations().catch(() => []);
  let flushed = 0;

  for (const item of pending) {
    try {
      await dispatchMutation(token, item);
      await removeSyncMutation(item.id);
      flushed += 1;
    } catch (err) {
      // Drop unrecoverable 4xx client errors (e.g. already deleted 404); stop on network/5xx.
      if (err?.status >= 400 && err?.status < 500) {
        await removeSyncMutation(item.id);
        flushed += 1;
      } else {
        break;
      }
    }
  }

  const remaining = (await listPendingSyncMutations().catch(() => [])).length;
  return { flushed, remaining };
}

export async function syncOfflinePacks(token) {
  const localPacks = await listOfflinePacks().catch(() => []);
  let updatedCount = 0;

  for (const existing of localPacks) {
    try {
      const latest = await downloadLanguagePack(existing.languageCode);
      if (
        latest.pack_version !== existing.packVersion ||
        latest.phrase_count !== existing.phraseCount
      ) {
        await saveOfflinePack(latest);
        updatedCount += 1;
      }
      if (token) {
        await upsertOfflinePackRecord(token, {
          language_code: latest.language.code,
          pack_version: latest.pack_version,
          phrase_count: latest.phrase_count,
        }).catch(() => {});
      }
    } catch {
      // Keep existing local pack intact if server is unreachable.
    }
  }

  return { updatedCount, totalPacks: localPacks.length };
}

export async function hydrateUserPhrasebookData(token) {
  if (!token) return { favoritesHydrated: 0, recentHydrated: 0 };
  let favoritesHydrated = 0;
  let recentHydrated = 0;

  try {
    const favRes = await fetchFavorites(token);
    for (const fav of favRes?.favorites || []) {
      if (fav.phrase) {
        await saveLocalFavorite(fav.phrase, fav.language_code);
        favoritesHydrated += 1;
      }
    }
  } catch {
    // Ignore when backend/auth unavailable.
  }

  try {
    const recRes = await fetchRecentPhrases(token);
    for (const rec of recRes?.recent || []) {
      if (rec.phrase) {
        await recordLocalRecent(rec.phrase, rec.language_code, rec.context);
        recentHydrated += 1;
      }
    }
  } catch {
    // Ignore when backend/auth unavailable.
  }

  return { favoritesHydrated, recentHydrated };
}

export async function runFullSync(token) {
  const queueResult = await flushSyncQueue(token);
  const packsResult = await syncOfflinePacks(token);
  const hydrateResult = await hydrateUserPhrasebookData(token);
  return {
    ...queueResult,
    ...packsResult,
    ...hydrateResult,
    syncedAt: new Date().toISOString(),
  };
}
