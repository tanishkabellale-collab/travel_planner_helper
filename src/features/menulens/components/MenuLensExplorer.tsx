"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CloseIcon, SearchIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DietaryFilterBar } from "@/features/menulens/components/DietaryFilterBar";
import { DishAnalysisCard } from "@/features/menulens/components/DishAnalysisCard";
import { MenuLensOfficialPanel } from "@/features/menulens/components/MenuLensOfficialPanel";
import { MenuSafetyBanner } from "@/features/menulens/components/MenuSafetyBanner";
import { MenuUploadReview } from "@/features/menulens/components/MenuUploadReview";
import { StaffQuestionList } from "@/features/menulens/components/StaffPhraseCard";
import {
  clearMenuLensOfflineCache,
  filterRelevantStaffPhrases,
  loadMenuLensCatalogFromCache,
  lookupOfflineCatalog,
  saveMenuLensCatalogToCache,
} from "@/features/menulens/lib/menulens-offline";
import {
  buildRuleEvaluationContext,
  evaluateMenuItem,
} from "@/features/menulens/lib/menulens-rules";
import type {
  MenuLensCatalogData,
  OfflineCatalogLookupResult,
  TranslationLanguage,
  UserDietaryPreferences,
} from "@/features/menulens/types";
import type { ApiResponse } from "@/types";

type ExplorerTab = "demo" | "scan" | "dishes" | "phrases";

const INITIAL_PREFERENCES: UserDietaryPreferences = {
  vegetarian: true,
  vegan: false,
  jainExclusions: [],
  checkHalalStatement: false,
  allergenExclusions: ["peanut"],
};

interface MenuLensExplorerProps {
  initialCatalog: MenuLensCatalogData | null;
  initialError: string | null;
  isVisionConfigured: boolean;
  isTranslateConfigured: boolean;
}

export function MenuLensExplorer({
  initialCatalog,
  initialError,
  isVisionConfigured,
  isTranslateConfigured,
}: MenuLensExplorerProps) {
  const [catalog, setCatalog] = useState<MenuLensCatalogData | null>(initialCatalog);
  const [error, setError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  const [isOnline, setIsOnline] = useState(true);
  const [usingOfflineCache, setUsingOfflineCache] = useState(false);
  const [cacheState, setCacheState] = useState<OfflineCatalogLookupResult>({
    status: "missing",
    cachedAt: null,
    expiresAt: null,
    isStale: false,
    catalog: null,
    message: "Checking IndexedDB offline cache...",
  });

  const [activeTab, setActiveTab] = useState<ExplorerTab>("scan");
  const [selectedMenuId, setSelectedMenuId] = useState<number>(initialCatalog?.menus[0]?.id ?? 1);
  const [searchQuery, setSearchQuery] = useState("");
  const [displayLanguage, setDisplayLanguage] = useState<TranslationLanguage>("en");
  const [preferences, setPreferences] = useState<UserDietaryPreferences>(INITIAL_PREFERENCES);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Automatically hydrate IndexedDB cache on online catalog load, or recover from cache offline
  useEffect(() => {
    let active = true;
    async function syncOrFallback() {
      if (initialCatalog) {
        const saved = await saveMenuLensCatalogToCache(initialCatalog);
        if (!active) return;
        if (saved.saved && saved.record) {
          setCacheState({
            status: "hit",
            cachedAt: saved.record.cachedAt,
            expiresAt: saved.record.expiresAt,
            isStale: false,
            catalog: saved.record.catalog,
            message: saved.message,
          });
        } else {
          const check = await loadMenuLensCatalogFromCache();
          if (active) setCacheState(check);
        }
        return;
      }

      const cached = await loadMenuLensCatalogFromCache();
      if (!active) return;
      setCacheState(cached);
      if (cached.catalog && (cached.status === "hit" || cached.status === "stale")) {
        setCatalog(cached.catalog);
        setUsingOfflineCache(true);
        setSelectedMenuId(cached.catalog.menus[0]?.id ?? 1);
        setError(null);
      }
    }
    void syncOrFallback();
    return () => {
      active = false;
    };
  }, [initialCatalog]);

  const handleSyncCatalog = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/menulens", { cache: "no-store" });
      const payload = (await response.json()) as ApiResponse<
        MenuLensCatalogData & { isVisionConfigured?: boolean }
      >;
      if (!response.ok || !payload.ok) {
        throw new Error(!payload.ok ? payload.error.message : "Failed to load Menu Lens catalog.");
      }

      const freshCatalog: MenuLensCatalogData = {
        allergens: payload.data.allergens,
        ingredients: payload.data.ingredients,
        dishes: payload.data.dishes,
        menus: payload.data.menus,
        menuItems: payload.data.menuItems,
        staffPhrases: payload.data.staffPhrases,
        dietRules: payload.data.dietRules,
      };
      setCatalog(freshCatalog);
      setUsingOfflineCache(false);
      if (freshCatalog.menus[0] && !freshCatalog.menus.some((m) => m.id === selectedMenuId)) {
        setSelectedMenuId(freshCatalog.menus[0].id);
      }

      const saved = await saveMenuLensCatalogToCache(freshCatalog);
      if (saved.saved && saved.record) {
        setCacheState({
          status: "hit",
          cachedAt: saved.record.cachedAt,
          expiresAt: saved.record.expiresAt,
          isStale: false,
          catalog: saved.record.catalog,
          message: saved.message,
        });
      }
    } catch (err) {
      const cached = await loadMenuLensCatalogFromCache();
      setCacheState(cached);
      if (cached.catalog) {
        setCatalog(cached.catalog);
        setUsingOfflineCache(true);
      } else {
        setError(err instanceof Error ? err.message : "Unable to load Menu Lens catalog.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [selectedMenuId]);

  async function handleClearOfflineCache() {
    await clearMenuLensOfflineCache();
    setCacheState({
      status: "missing",
      cachedAt: null,
      expiresAt: null,
      isStale: false,
      catalog: null,
      message: "Offline cache cleared.",
    });
  }

  const context = useMemo(() => (catalog ? buildRuleEvaluationContext(catalog) : null), [catalog]);

  const selectedMenu = useMemo(
    () => catalog?.menus.find((m) => m.id === selectedMenuId) ?? catalog?.menus[0] ?? null,
    [catalog, selectedMenuId],
  );

  const activeMenuItems = useMemo(() => {
    if (!catalog || !selectedMenu) return [];
    const q = searchQuery.trim().toLowerCase();
    return catalog.menuItems.filter((item) => {
      if (item.menuId !== selectedMenu.id) return false;
      if (!q) return true;
      return (
        item.originalName.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [catalog, searchQuery, selectedMenu]);

  const offlineDishes = useMemo(() => {
    if (!catalog) return [];
    return lookupOfflineCatalog(searchQuery, catalog).dishes;
  }, [catalog, searchQuery]);

  const relevantPhrases = useMemo(() => {
    if (!catalog) return [];
    const searched = lookupOfflineCatalog(searchQuery, catalog).staffPhrases;
    return filterRelevantStaffPhrases(searched, preferences);
  }, [catalog, preferences, searchQuery]);

  return (
    <div className="space-y-6">
      <MenuSafetyBanner />

      <MenuLensOfficialPanel />

      {/* Offline & IndexedDB Cache Bar */}
      <section
        aria-label="Offline catalog cache status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-4 text-xs"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isOnline ? "success" : "amber"}>
            {isOnline ? "Online" : "Offline Mode"}
          </Badge>
          <Badge
            variant={
              cacheState.status === "hit"
                ? "navy"
                : cacheState.status === "stale"
                  ? "amber"
                  : "muted"
            }
          >
            IndexedDB Cache:{" "}
            {cacheState.status === "hit"
              ? "Current"
              : cacheState.status === "stale"
                ? "Outdated (Stale)"
                : cacheState.status === "missing"
                  ? "Empty"
                  : "Unavailable"}
          </Badge>
          {usingOfflineCache ? (
            <Badge variant="accent">Serving Offline Cached Catalog</Badge>
          ) : null}
          {cacheState.cachedAt ? (
            <span className="font-mono text-[11px] text-text-muted">
              Synced: {cacheState.cachedAt.slice(0, 16).replace("T", " ")}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={isLoading || !isOnline}
            onClick={() => void handleSyncCatalog()}
          >
            {isLoading ? "Syncing..." : "Sync Offline Cache"}
          </Button>
          {cacheState.status === "hit" || cacheState.status === "stale" ? (
            <Button variant="ghost" size="sm" onClick={() => void handleClearOfflineCache()}>
              Clear Cache
            </Button>
          ) : null}
        </div>
      </section>

      {isLoading && !catalog ? (
        <LoadingState label="Loading Menu Lens catalog and curated rules" rows={5} />
      ) : null}

      {error && !catalog ? (
        <ErrorState
          title="Menu Lens database unavailable"
          message={error}
          onRetry={() => void handleSyncCatalog()}
        />
      ) : null}

      {catalog && context ? (
        <>
          <DietaryFilterBar
            preferences={preferences}
            onChange={setPreferences}
            onReset={() => setPreferences(INITIAL_PREFERENCES)}
          />

          {/* Workspace Mode Switcher, Search & Target Language */}
          <div className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Menu Lens tools">
                {(
                  [
                    { id: "scan", label: "Scan / Upload Menu" },
                    { id: "phrases", label: `Staff Questions (${catalog.staffPhrases.length})` },
                    { id: "dishes", label: `Curated Dishes (${catalog.dishes.length})` },
                    { id: "demo", label: "Demo Simulator (Menus A/B/C)" },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={[
                        "rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors",
                        active
                          ? "border-accent bg-accent text-white"
                          : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                      ].join(" ")}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-0 flex-1 sm:w-64">
                  <label htmlFor="menulens-search" className="sr-only">
                    Filter dishes, menu items, or staff phrases
                  </label>
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    id="menulens-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter dishes or terms..."
                    className="w-full rounded-xl border border-border-subtle bg-surface py-2 pr-8 pl-9 text-xs text-text-primary"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear filter"
                      className="absolute top-1/2 right-2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-text-muted hover:bg-surface-muted"
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>

                <label className="flex items-center gap-1.5 text-xs text-text-muted">
                  <span className="font-mono text-[11px]">Translate:</span>
                  <select
                    value={displayLanguage}
                    onChange={(e) => setDisplayLanguage(e.target.value as TranslationLanguage)}
                    className="rounded-xl border border-border-subtle bg-surface px-2.5 py-2 text-xs font-medium text-text-primary"
                  >
                    <option value="en">English (EN)</option>
                    <option value="hi">Hindi (HI)</option>
                    <option value="mr">Marathi (MR)</option>
                  </select>
                </label>
              </div>
            </div>

            {activeTab === "demo" ? (
              <div className="space-y-3 border-t border-border-subtle pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    {catalog.menus.map((menu) => {
                      const active = selectedMenu?.id === menu.id;
                      return (
                        <button
                          key={menu.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedMenuId(menu.id)}
                          className={[
                            "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                            active
                              ? "border-navy-brand bg-navy-brand text-white"
                              : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                          ].join(" ")}
                        >
                          {menu.name}
                        </button>
                      );
                    })}
                  </div>
                  {selectedMenu ? (
                    <span className="text-xs text-text-muted">
                      Scenario: <strong className="text-navy-brand">{selectedMenu.scenario}</strong>
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          {activeTab === "demo" ? (
            <div className="space-y-4">
              {activeMenuItems.length === 0 ? (
                <EmptyState
                  title="No demo menu items match your search"
                  description="Clear the dish filter or switch between Fictional Menus A, B, and C."
                  actionLabel="Clear Search Filter"
                  onAction={() => setSearchQuery("")}
                />
              ) : (
                <div className="space-y-4">
                  {activeMenuItems.map((item) => {
                    const evaluation = evaluateMenuItem(item, preferences, context);
                    return (
                      <DishAnalysisCard
                        key={item.id}
                        item={item}
                        evaluation={evaluation}
                        displayLanguage={displayLanguage}
                        isOffline={!isOnline}
                        isTranslateConfigured={isTranslateConfigured}
                      />
                    );
                  })}
                </div>
              )}

              <StaffQuestionList
                phrases={relevantPhrases}
                title="Recommended Staff Questions for Active Exclusions"
              />
            </div>
          ) : null}

          {activeTab === "scan" ? (
            <div className="space-y-6">
              <MenuUploadReview
                context={context}
                isVisionConfigured={isVisionConfigured}
                sharedPreferences={preferences}
              />
              <StaffQuestionList
                phrases={relevantPhrases}
                title="Staff Questions to Verify Scanned Items"
              />
            </div>
          ) : null}

          {activeTab === "dishes" ? (
            offlineDishes.length === 0 ? (
              <EmptyState
                title="No curated dishes match your query"
                description="Try searching by dish name (English or Marathi) or region such as Maharashtra or Konkan."
                actionLabel="Reset Search"
                onAction={() => setSearchQuery("")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {offlineDishes.map((dish) => {
                  const previewItem = {
                    id: 5000 + dish.id,
                    dishId: dish.id,
                    originalName: dish.name,
                    description: null,
                    priceInr: null,
                    menuLanguage: "en" as const,
                    matchStatus: "confirmed" as const,
                    halalStatement: null,
                    halalCertificationStated: false,
                    evidence: [],
                  };
                  const evaluation = evaluateMenuItem(previewItem, preferences, context);
                  return (
                    <article
                      key={dish.id}
                      className="space-y-2.5 rounded-2xl border border-border-subtle bg-surface-elevated p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="navy">{dish.region}</Badge>
                        <Badge
                          variant={
                            evaluation.overallStatus === "Warning"
                              ? "danger"
                              : evaluation.overallStatus === "Confirm"
                                ? "amber"
                                : "muted"
                          }
                        >
                          Illustrative Check: {evaluation.overallStatus}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-bold text-navy-brand">
                        {dish.name}{" "}
                        <span className="font-normal text-text-muted">({dish.nameMr})</span>
                      </h3>
                      <p className="text-text-muted">{dish.description}</p>
                      <p className="font-mono text-[11px] text-text-muted">
                        Spice estimate: {dish.spiceEstimate} · Typical ingredients (
                        {dish.ingredients.length}):{" "}
                        {dish.ingredients
                          .map((di) => context.ingredientsById.get(di.ingredientId)?.name)
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </article>
                  );
                })}
              </div>
            )
          ) : null}

          {activeTab === "phrases" ? (
            relevantPhrases.length === 0 ? (
              <EmptyState
                title="No staff phrases match your query"
                description="Clear the search filter to browse all 20 trilingual staff phrases."
                actionLabel="Show All Phrases"
                onAction={() => setSearchQuery("")}
              />
            ) : (
              <StaffQuestionList
                phrases={relevantPhrases}
                title="Trilingual Staff-Question Cards"
              />
            )
          ) : null}
        </>
      ) : null}
    </div>
  );
}
