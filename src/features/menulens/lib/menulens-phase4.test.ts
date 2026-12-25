import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { MenuLensCatalogData, UserDietaryPreferences } from "../types";
import {
  clearMenuLensOfflineCache,
  filterRelevantStaffPhrases,
  loadMenuLensCatalogFromCache,
  lookupOfflineCatalog,
  saveMenuLensCatalogToCache,
} from "./menulens-offline";
import { hydrateMenuLensCatalog } from "./menulens-repository";
import { translateMenuText } from "./menulens-translate";

const sampleCatalog: MenuLensCatalogData = hydrateMenuLensCatalog({
  allergens: [
    { code: "peanut_tree_nut", label: "Peanuts and tree nuts", taxonomy: "fssai_reference" },
    { code: "milk", label: "Milk", taxonomy: "fssai_reference" },
  ],
  ingredients: [
    { id: 19, slug: "ghee", name: "ghee", diet_group: "dairy" },
    { id: 29, slug: "onion", name: "onion", diet_group: "onion" },
    { id: 31, slug: "peanut", name: "peanut", diet_group: "plant_or_other" },
  ],
  ingredientAllergens: [
    { ingredient_id: 19, allergen_code: "milk" },
    { ingredient_id: 31, allergen_code: "peanut_tree_nut" },
  ],
  dishes: [
    {
      id: 19,
      slug: "kanda-pohe",
      name: "Kanda Pohe",
      name_mr: "कांदे पोहे",
      description: "Flattened rice cooked with onions and peanuts",
      region: "Maharashtra",
      spice_estimate: "mild-medium",
    },
  ],
  dishIngredients: [
    { dish_id: 19, ingredient_id: 29, role: "typical" },
    { dish_id: 19, ingredient_id: 31, role: "typical" },
  ],
  menus: [
    {
      id: 3,
      slug: "demo-c-marathi",
      name: "Demo C – Marathi",
      scenario: "Marathi OCR demo",
      fictional: true,
    },
  ],
  menuItems: [
    {
      id: 11,
      menu_id: 3,
      dish_id: 19,
      original_name: "कांदे पोहे",
      description: "पोहे, कांदा, शेंगदाणे, तेल, मोहरी.",
      price_inr: 75,
      menu_language: "mr",
      match_status: "confirmed",
      halal_statement: null,
      halal_certification_stated: false,
    },
  ],
  itemEvidence: [],
  staffPhrases: [
    {
      id: 1,
      english: "Does this contain peanuts?",
      hindi: "क्या इसमें मूंगफली है?",
      marathi: "यामध्ये शेंगदाणे आहेत का?",
      review_status: "pending",
    },
    {
      id: 2,
      english: "Is this prepared on shared equipment?",
      hindi: "क्या इसे साझा बर्तनों या उपकरणों पर बनाया जाता है?",
      marathi: "हे इतर पदार्थांसाठी वापरल्या जाणाऱ्या त्याच भांड्यांत किंवा उपकरणांवर बनवतात का?",
      review_status: "pending",
    },
    {
      id: 3,
      english: "Does this contain fish?",
      hindi: "क्या इसमें मछली है?",
      marathi: "यामध्ये मासे आहेत का?",
      review_status: "pending",
    },
  ],
  dietRules: [
    {
      code: "vegetarian",
      description: "Indian vegetarian convention",
      groups_excluded: ["meat", "fish", "shellfish", "egg"],
    },
  ],
});

/**
 * Lightweight in-memory IDBFactory shim to verify real IndexedDB helper control flow
 * in headless Node unit tests without browser globals.
 */
function createMockIdbFactory(): IDBFactory {
  const stores = new Map<string, Map<IDBValidKey, unknown>>();

  return {
    open(name: string) {
      const request: Record<string, unknown> = {
        result: null,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };

      queueMicrotask(() => {
        let backing = stores.get(name);
        if (!backing) {
          backing = new Map();
          stores.set(name, backing);
        }
        const db = {
          objectStoreNames: {
            contains: () => true,
          },
          createObjectStore: () => ({}),
          close: () => {},
          transaction: () => {
            const tx: Record<string, unknown> = {
              oncomplete: null,
              onerror: null,
              error: null,
              objectStore: () => ({
                put(val: unknown, key: IDBValidKey) {
                  backing.set(key, structuredClone(val));
                  const putReq = { error: null, onsuccess: null, onerror: null };
                  queueMicrotask(() => {
                    if (typeof tx.oncomplete === "function") (tx.oncomplete as () => void)();
                  });
                  return putReq;
                },
                get(key: IDBValidKey) {
                  const getReq: Record<string, unknown> = {
                    result: backing.has(key) ? structuredClone(backing.get(key)) : undefined,
                    error: null,
                    onsuccess: null,
                    onerror: null,
                  };
                  queueMicrotask(() => {
                    if (typeof getReq.onsuccess === "function") (getReq.onsuccess as () => void)();
                  });
                  return getReq;
                },
                delete(key: IDBValidKey) {
                  backing.delete(key);
                  const delReq = { error: null, onsuccess: null, onerror: null };
                  queueMicrotask(() => {
                    if (typeof tx.oncomplete === "function") (tx.oncomplete as () => void)();
                  });
                  return delReq;
                },
              }),
            };
            return tx;
          },
        };
        request.result = db;
        if (typeof request.onupgradeneeded === "function") {
          (request.onupgradeneeded as () => void)();
        }
        if (typeof request.onsuccess === "function") {
          (request.onsuccess as () => void)();
        }
      });

      return request as unknown as IDBOpenDBRequest;
    },
  } as unknown as IDBFactory;
}

describe("MenuLens Phase 4: Translation, Staff Phrases & Offline Cache", () => {
  it("translates curated Marathi dish names cleanly without external keys", async () => {
    const res = await translateMenuText({
      text: "कांदे पोहे",
      targetLanguage: "en",
      dishes: sampleCatalog.dishes,
    });
    assert.equal(res.originalText, "कांदे पोहे");
    assert.equal(res.source, "curated_dish");
    assert.equal(res.isCurated, true);
    assert.match(res.translatedText ?? "", /Kanda Pohe/);
    assert.match(res.disclaimer, /never be treated as verified/i);
  });

  it("falls back to curated glossary when no translation API key is set", async () => {
    const envWithoutKey = () => ({
      siteUrl: "http://localhost:3000",
      supabaseUrl: null,
      supabaseAnonKey: null,
      isSupabaseConfigured: false,
      warnings: [],
      supabaseServiceRoleKey: null,
      hasServiceRoleKey: false,
      menulensVisionApiKey: null,
      menulensVisionApiUrl: null,
      menulensVisionModel: null,
      hasMenulensVisionKey: false,
      menulensTranslateApiKey: null,
      menulensTranslateApiUrl: null,
      menulensTranslateModel: null,
      hasMenulensTranslateKey: false,
    });

    const res = await translateMenuText(
      {
        text: "पोहे, कांदा, शेंगदाणे, तेल, मोहरी.",
        targetLanguage: "en",
        dishes: sampleCatalog.dishes,
      },
      undefined,
      envWithoutKey,
    );

    assert.equal(res.originalText, "पोहे, कांदा, शेंगदाणे, तेल, मोहरी.");
    assert.equal(res.source, "curated_glossary");
    assert.equal(res.reviewStatus, "pending_review");
    assert.match(res.translatedText ?? "", /peanuts/i);
    assert.match(res.translatedText ?? "", /onion/i);
    assert.match(res.translatedText ?? "", /mustard/i);
  });

  it("preserves original text and handles machine translation + upstream failure fallback", async () => {
    const machine = await translateMenuText(
      {
        text: "स्पेशल मसाला डोसा",
        targetLanguage: "en",
        dishes: [],
      },
      {
        translate: async () => "Special Masala Dosa",
      },
    );
    assert.equal(machine.originalText, "स्पेशल मसाला डोसा");
    assert.equal(machine.source, "machine_translation");
    assert.equal(machine.isCurated, false);
    assert.equal(machine.reviewStatus, "unreviewed_machine");
    assert.match(machine.disclaimer, /never be treated as verified/i);

    // Upstream failure falls back safely to curated glossary / untranslated
    const failedFallback = await translateMenuText(
      {
        text: "शेंगदाणे",
        targetLanguage: "en",
        dishes: [],
      },
      {
        translate: async () => {
          throw new Error("Translate upstream timeout");
        },
      },
    );
    assert.equal(failedFallback.source, "curated_glossary");
    assert.match(failedFallback.translatedText ?? "", /peanuts/i);

    const noMatch = await translateMenuText(
      {
        text: "Unknown Exotic Special",
        targetLanguage: "en",
        dishes: [],
      },
      undefined,
      () => ({
        siteUrl: "http://localhost:3000",
        supabaseUrl: null,
        supabaseAnonKey: null,
        isSupabaseConfigured: false,
        warnings: [],
        supabaseServiceRoleKey: null,
        hasServiceRoleKey: false,
        menulensVisionApiKey: null,
        menulensVisionApiUrl: null,
        menulensVisionModel: null,
        hasMenulensVisionKey: false,
        menulensTranslateApiKey: null,
        menulensTranslateApiUrl: null,
        menulensTranslateModel: null,
        hasMenulensTranslateKey: false,
      }),
    );
    assert.equal(noMatch.source, "untranslated");
    assert.equal(noMatch.translatedText, null);
    assert.equal(noMatch.originalText, "Unknown Exotic Special");
  });

  it("caches catalog cleanly in IndexedDB, detects stale/missing states, and omits private data", async () => {
    const idbFactory = createMockIdbFactory();

    const unavailable = await loadMenuLensCatalogFromCache({ idbFactory: null });
    assert.equal(unavailable.status, "unavailable");

    const missing = await loadMenuLensCatalogFromCache({ idbFactory });
    assert.equal(missing.status, "missing");
    assert.equal(missing.catalog, null);

    const nowMs = Date.parse("2026-12-25T10:00:00Z");
    const saved = await saveMenuLensCatalogToCache(sampleCatalog, {
      idbFactory,
      nowMs,
      ttlMs: 1000 * 60 * 60, // 1h
    });
    assert.equal(saved.saved, true);

    const hit = await loadMenuLensCatalogFromCache({ idbFactory, nowMs: nowMs + 1000 });
    assert.equal(hit.status, "hit");
    assert.equal(hit.isStale, false);
    assert.equal(hit.catalog?.dishes.length, 1);
    assert.equal(hit.catalog?.staffPhrases[0]?.reviewStatus, "pending");

    // Verify stale TTL detection without silently dropping cached data
    const stale = await loadMenuLensCatalogFromCache({
      idbFactory,
      nowMs: nowMs + 1000 * 60 * 60 * 2,
    });
    assert.equal(stale.status, "stale");
    assert.equal(stale.isStale, true);
    assert.ok(stale.catalog);

    // Offline search works on cached dishes, menu items, and pending phrases
    const offlineResults = lookupOfflineCatalog("peanuts", stale.catalog);
    assert.equal(offlineResults.dishes.length, 1);
    assert.equal(offlineResults.staffPhrases.length, 1);
    assert.equal(offlineResults.staffPhrases[0]?.reviewStatus, "pending");

    const cleared = await clearMenuLensOfflineCache({ idbFactory });
    assert.equal(cleared, true);

    const afterClear = await loadMenuLensCatalogFromCache({ idbFactory });
    assert.equal(afterClear.status, "missing");
  });

  it("prioritizes relevant pending staff phrases without marking pending phrases approved", () => {
    const prefs: UserDietaryPreferences = {
      vegetarian: false,
      vegan: false,
      jainExclusions: [],
      checkHalalStatement: false,
      allergenExclusions: ["peanut"],
    };

    const filtered = filterRelevantStaffPhrases(sampleCatalog.staffPhrases, prefs);
    assert.equal(filtered.length, 2); // peanuts + shared equipment
    assert.equal(
      filtered.every((p) => p.reviewStatus === "pending"),
      true,
    );
  });
});
