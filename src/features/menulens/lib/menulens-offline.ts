import type {
  MenuDishDefinition,
  MenuItemInput,
  MenuLensCatalogData,
  OfflineCachedCatalog,
  OfflineCatalogLookupResult,
  StaffPhraseEntry,
  UserDietaryPreferences,
} from "@/features/menulens/types";
import { sanitizeMenuText } from "./menulens-matching";

export const MENULENS_IDB_NAME = "safargo_menulens_v1";
export const MENULENS_IDB_VERSION = 1;
export const MENULENS_IDB_STORE = "catalog";
export const MENULENS_IDB_RECORD_KEY = "published_catalog_v1";
export const DEFAULT_OFFLINE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface OfflineStorageOptions {
  idbFactory?: IDBFactory | null;
  ttlMs?: number;
  nowMs?: number;
}

function getIdbFactory(override?: IDBFactory | null): IDBFactory | null {
  if (override !== undefined) return override;
  if (typeof globalThis !== "undefined" && "indexedDB" in globalThis && globalThis.indexedDB) {
    return globalThis.indexedDB;
  }
  return null;
}

/**
 * Whitelist strictly published Menu Lens reference data before writing to IndexedDB.
 * Guarantees uploaded photos or user allergy profiles are never cached locally.
 */
function sanitizeCatalogForOfflineCache(catalog: MenuLensCatalogData): MenuLensCatalogData {
  return {
    allergens: catalog.allergens,
    ingredients: catalog.ingredients,
    dishes: catalog.dishes,
    menus: catalog.menus,
    menuItems: catalog.menuItems,
    staffPhrases: catalog.staffPhrases,
    dietRules: catalog.dietRules,
  };
}

function openMenuLensDb(idb: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = idb.open(MENULENS_IDB_NAME, MENULENS_IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(MENULENS_IDB_STORE)) {
        db.createObjectStore(MENULENS_IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

export async function saveMenuLensCatalogToCache(
  catalog: MenuLensCatalogData,
  options: OfflineStorageOptions = {},
): Promise<{ saved: boolean; record: OfflineCachedCatalog | null; message: string }> {
  const idb = getIdbFactory(options.idbFactory);
  if (!idb) {
    return {
      saved: false,
      record: null,
      message: "IndexedDB is unavailable in this environment.",
    };
  }

  const nowMs = options.nowMs ?? Date.now();
  const ttlMs = options.ttlMs ?? DEFAULT_OFFLINE_CACHE_TTL_MS;
  const record: OfflineCachedCatalog = {
    version: MENULENS_IDB_VERSION,
    cachedAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(nowMs + ttlMs).toISOString(),
    catalog: sanitizeCatalogForOfflineCache(catalog),
  };

  let db: IDBDatabase | null = null;
  try {
    db = await openMenuLensDb(idb);
    await new Promise<void>((resolve, reject) => {
      if (!db) return reject(new Error("IndexedDB unavailable."));
      const tx = db.transaction(MENULENS_IDB_STORE, "readwrite");
      const store = tx.objectStore(MENULENS_IDB_STORE);
      const putReq = store.put(record, MENULENS_IDB_RECORD_KEY);
      putReq.onerror = () => reject(putReq.error ?? new Error("Failed to write cache record."));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed."));
    });
    return {
      saved: true,
      record,
      message: "Published dishes, demo menus, and staff phrases cached for offline lookup.",
    };
  } catch (err) {
    return {
      saved: false,
      record: null,
      message: err instanceof Error ? err.message : "Failed saving offline Menu Lens cache.",
    };
  } finally {
    db?.close();
  }
}

export async function loadMenuLensCatalogFromCache(
  options: OfflineStorageOptions = {},
): Promise<OfflineCatalogLookupResult> {
  const idb = getIdbFactory(options.idbFactory);
  if (!idb) {
    return {
      status: "unavailable",
      cachedAt: null,
      expiresAt: null,
      isStale: false,
      catalog: null,
      message: "Offline browser cache (IndexedDB) is unavailable.",
    };
  }

  let db: IDBDatabase | null = null;
  try {
    db = await openMenuLensDb(idb);
    const record = await new Promise<OfflineCachedCatalog | undefined>((resolve, reject) => {
      if (!db) return reject(new Error("IndexedDB unavailable."));
      const tx = db.transaction(MENULENS_IDB_STORE, "readonly");
      const store = tx.objectStore(MENULENS_IDB_STORE);
      const getReq = store.get(MENULENS_IDB_RECORD_KEY);
      getReq.onsuccess = () => resolve(getReq.result as OfflineCachedCatalog | undefined);
      getReq.onerror = () => reject(getReq.error ?? new Error("Failed reading cache record."));
    });

    if (!record || record.version !== MENULENS_IDB_VERSION || !record.catalog) {
      return {
        status: "missing",
        cachedAt: null,
        expiresAt: null,
        isStale: false,
        catalog: null,
        message:
          "No offline catalog cached yet. Connect once to sync published dishes and phrases.",
      };
    }

    const nowMs = options.nowMs ?? Date.now();
    const expiresMs = Date.parse(record.expiresAt);
    const isStale = Number.isNaN(expiresMs) || nowMs > expiresMs;

    if (isStale) {
      return {
        status: "stale",
        cachedAt: record.cachedAt,
        expiresAt: record.expiresAt,
        isStale: true,
        catalog: record.catalog,
        message:
          "Using outdated offline cache. Sync when online for updated curated records and phrase review statuses.",
      };
    }

    return {
      status: "hit",
      cachedAt: record.cachedAt,
      expiresAt: record.expiresAt,
      isStale: false,
      catalog: record.catalog,
      message: "Offline catalog cache is current.",
    };
  } catch (err) {
    return {
      status: "unavailable",
      cachedAt: null,
      expiresAt: null,
      isStale: false,
      catalog: null,
      message: err instanceof Error ? err.message : "Unable to read offline Menu Lens cache.",
    };
  } finally {
    db?.close();
  }
}

export async function clearMenuLensOfflineCache(
  options: OfflineStorageOptions = {},
): Promise<boolean> {
  const idb = getIdbFactory(options.idbFactory);
  if (!idb) return false;

  let db: IDBDatabase | null = null;
  try {
    db = await openMenuLensDb(idb);
    await new Promise<void>((resolve, reject) => {
      if (!db) return reject(new Error("IndexedDB unavailable."));
      const tx = db.transaction(MENULENS_IDB_STORE, "readwrite");
      const store = tx.objectStore(MENULENS_IDB_STORE);
      const delReq = store.delete(MENULENS_IDB_RECORD_KEY);
      delReq.onerror = () => reject(delReq.error ?? new Error("Failed deleting cache record."));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed."));
    });
    return true;
  } catch {
    return false;
  } finally {
    db?.close();
  }
}

export function lookupOfflineCatalog(
  rawQuery: string,
  catalog: MenuLensCatalogData,
): {
  dishes: readonly MenuDishDefinition[];
  menuItems: readonly MenuItemInput[];
  staffPhrases: readonly StaffPhraseEntry[];
} {
  const query = sanitizeMenuText(rawQuery).toLowerCase();
  if (!query) {
    return {
      dishes: catalog.dishes,
      menuItems: catalog.menuItems,
      staffPhrases: catalog.staffPhrases,
    };
  }

  const dishes = catalog.dishes.filter(
    (d) =>
      d.name.toLowerCase().includes(query) ||
      d.nameMr.includes(query) ||
      d.description.toLowerCase().includes(query) ||
      d.region.toLowerCase().includes(query),
  );

  const menuItems = catalog.menuItems.filter(
    (item) =>
      item.originalName.toLowerCase().includes(query) ||
      (item.description?.toLowerCase().includes(query) ?? false),
  );

  const staffPhrases = catalog.staffPhrases.filter(
    (p) =>
      p.english.toLowerCase().includes(query) ||
      p.hindi.includes(query) ||
      p.marathi.includes(query),
  );

  return { dishes, menuItems, staffPhrases };
}

export function filterRelevantStaffPhrases(
  phrases: readonly StaffPhraseEntry[],
  preferences: UserDietaryPreferences,
): readonly StaffPhraseEntry[] {
  const keywords: string[] = [];

  if (preferences.allergenExclusions.includes("peanut")) keywords.push("peanuts");
  if (preferences.allergenExclusions.includes("tree_nut")) keywords.push("tree nuts");
  if (preferences.allergenExclusions.includes("peanut_tree_nut")) {
    keywords.push("peanuts", "tree nuts");
  }
  if (preferences.allergenExclusions.includes("milk")) keywords.push("milk");
  if (preferences.allergenExclusions.includes("egg")) keywords.push("eggs");
  if (preferences.allergenExclusions.includes("gluten_cereals")) keywords.push("gluten");
  if (preferences.allergenExclusions.includes("soy")) keywords.push("soy");
  if (preferences.allergenExclusions.includes("fish")) keywords.push("fish");
  if (preferences.allergenExclusions.includes("crustaceans")) keywords.push("shellfish");
  if (preferences.allergenExclusions.includes("sesame")) keywords.push("sesame");
  if (preferences.allergenExclusions.includes("mustard")) keywords.push("mustard");
  if (preferences.jainExclusions.includes("onion")) keywords.push("onion");
  if (preferences.jainExclusions.includes("garlic")) keywords.push("garlic");
  if (preferences.jainExclusions.includes("root_vegetable")) keywords.push("root vegetables");
  if (preferences.vegetarian) keywords.push("vegetarian", "ghee", "same oil");
  if (preferences.vegan) keywords.push("vegan", "ghee", "milk");
  if (preferences.checkHalalStatement) keywords.push("halal");

  // Always include shared-equipment / cross-contact prompts when allergies/diet are checked
  if (preferences.allergenExclusions.length > 0) {
    keywords.push("shared equipment", "same oil");
  }

  if (keywords.length === 0) {
    return phrases;
  }

  const prioritized = phrases.filter((p) =>
    keywords.some((kw) => p.english.toLowerCase().includes(kw)),
  );
  return prioritized.length > 0 ? prioritized : phrases;
}
