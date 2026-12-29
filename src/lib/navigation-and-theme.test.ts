import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CATALOG_FEATURES,
  getCatalogFeaturesByCategory,
  getPreviewFeatureBySlug,
  NAV_CATEGORIES,
} from "@/lib/navigation";
import {
  ASSAM_RIVER_STORIES,
  DEFAULT_SAFAR_STATE,
  DISCOVER_ASSAM_ITEMS,
  DISCOVER_MAHARASHTRA_ITEMS,
  resolveSupportedState,
  SAHYADRI_FORTS,
  STATE_THEMES,
} from "@/lib/state-theme";

describe("Safar Go State Themes (Maharashtra & Assam) & 20-Feature Navigation Registry", () => {
  it("defaults to Maharashtra and resolves Assam cleanly while never falling back to Rajasthan", () => {
    assert.equal(DEFAULT_SAFAR_STATE, "maharashtra");
    assert.equal(resolveSupportedState(undefined), "maharashtra");
    assert.equal(resolveSupportedState("rajasthan"), "maharashtra");
    assert.equal(resolveSupportedState("assam"), "assam");
    assert.equal(resolveSupportedState(" Assam "), "assam");

    assert.equal(STATE_THEMES[0]?.id, "maharashtra");
    assert.equal(STATE_THEMES[1]?.id, "assam");
    assert.equal(STATE_THEMES.length, 6);
    assert.deepEqual(
      SAHYADRI_FORTS.map((fort) => fort.id),
      ["raigad", "rajgad", "shivneri", "sinhagad"],
    );
    assert.deepEqual(
      ASSAM_RIVER_STORIES.map((story) => story.id),
      ["majuli", "sualkuchi", "brahmaputra-tea", "kaziranga-wetlands"],
    );
    assert.equal(DISCOVER_ASSAM_ITEMS.length, 6);

    const mhCategories = new Set(DISCOVER_MAHARASHTRA_ITEMS.map((item) => item.category));
    for (const requiredCategory of [
      "Sahyadri & Hill Stations",
      "Konkan Coast",
      "Ancient Heritage",
      "Spiritual Tourism",
      "Cities & Culture",
      "Art & Traditions",
    ] as const) {
      assert.ok(mhCategories.has(requiredCategory), `Missing category ${requiredCategory}`);
    }
  });

  it("registers all 20 features across the 6 categories without duplicate #6 routes", () => {
    assert.equal(NAV_CATEGORIES.length, 6);
    assert.equal(CATALOG_FEATURES.length, 20);

    const numbers = CATALOG_FEATURES.map((f) => f.number).sort((a, b) => a - b);
    assert.deepEqual(
      numbers,
      Array.from({ length: 20 }, (_, i) => i + 1),
    );

    const planLocal = getCatalogFeaturesByCategory("plan").find((f) => f.number === 6);
    const eatLocal = getCatalogFeaturesByCategory("eat-explore").find((f) => f.number === 6);
    assert.ok(planLocal);
    assert.ok(eatLocal);
    assert.equal(planLocal.href, "/features/localpicks");
    assert.equal(eatLocal.href, "/features/localpicks");
    assert.equal(planLocal.linkedModuleSlug, "localpicks");
  });

  it("marks all 19 integrated features as live and routes remaining 1 feature to Coming Soon preview", () => {
    const liveNumbers = CATALOG_FEATURES.filter((f) => f.isAvailable)
      .map((f) => f.number)
      .sort((a, b) => a - b);
    assert.deepEqual(
      liveNumbers,
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
    );

    const womenSafety = getCatalogFeaturesByCategory("safety-health").find((f) => f.number === 2);
    assert.ok(womenSafety);
    assert.equal(womenSafety.href, "/features/women-safety");
    assert.equal(womenSafety.linkedModuleSlug, "women-safety");

    const currencyHelper = getCatalogFeaturesByCategory("money-help").find((f) => f.number === 12);
    assert.ok(currencyHelper);
    assert.equal(currencyHelper.href, "/features/currency-helper");
    assert.equal(currencyHelper.linkedModuleSlug, "currency-helper");

    const visaChecker = getCatalogFeaturesByCategory("plan").find((f) => f.number === 14);
    assert.ok(visaChecker);
    assert.equal(visaChecker.href, "/features/visa-checker");
    assert.equal(visaChecker.linkedModuleSlug, "visa-checker");

    const flightAssist = getCatalogFeaturesByCategory("move").find((f) => f.number === 15);
    assert.ok(flightAssist);
    assert.equal(flightAssist.href, "/features/flight-assist");
    assert.equal(flightAssist.linkedModuleSlug, "flight-assist");

    const travelInsurance = getCatalogFeaturesByCategory("safety-health").find(
      (f) => f.number === 17,
    );
    assert.ok(travelInsurance);
    assert.equal(travelInsurance.href, "/features/travel-insurance");
    assert.equal(travelInsurance.linkedModuleSlug, "travel-insurance");

    const previewItems = CATALOG_FEATURES.filter((f) => !f.isAvailable);
    assert.equal(previewItems.length, 1);
    for (const item of previewItems) {
      assert.ok(item.previewSlug);
      const resolved = getPreviewFeatureBySlug(item.previewSlug);
      assert.equal(resolved?.number, item.number);
      assert.equal(item.href, `/features/preview/${item.previewSlug}`);
    }
  });
});
