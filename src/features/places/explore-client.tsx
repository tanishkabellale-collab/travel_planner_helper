"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Accessibility,
  Bot,
  Compass,
  Heart,
  Map as MapIcon,
  List as ListIcon,
  Search,
  SlidersHorizontal,
  Stethoscope,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import { EXPLORE_FILTERS, PLACE_TYPE_LABELS } from "@/lib/constants";
import type { PlaceSummary, PlaceType } from "@/lib/types";
import { cn, formatFactValue } from "@/lib/utils";
import { ErrorBoundary } from "@/components/error-boundary";
import { PalaceLineArt, PlaceCardIllustration } from "@/components/heritage-art";
import { MotionReveal } from "@/components/motion-card";
import {
  EmptyState,
  ErrorState,
  PlaceCardSkeleton,
} from "@/components/state-panels";
import { DemoBadge, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { PlaceDetailPanel } from "./place-detail-panel";
import { MapLegend, PlaceMap } from "./place-map";
import { ReportForm } from "./report-form";

interface ExploreClientProps {
  initialPlaces: PlaceSummary[];
  initialSavedIds: string[];
  mode: "demo" | "supabase";
}

const TYPE_OPTIONS: Array<{ value: "" | PlaceType; label: string }> = [
  { value: "", label: "All types" },
  { value: "doctor", label: "Doctors" },
  { value: "wifi", label: "WiFi" },
  { value: "charging", label: "Charging" },
  { value: "access", label: "Accessibility" },
];

function FacilityChips({ place }: { place: PlaceSummary }) {
  const highlights: Array<{ icon: React.ReactNode; label: string }> = [];
  const mbps = place.facts.find((f) => f.key === "download_mbps" && f.status !== "unknown");
  const feeMin = place.facts.find((f) => f.key === "fee_min" && f.status !== "unknown");
  const sockets = place.facts.find((f) => f.key === "working" && f.status !== "unknown");
  const stepFree = place.facts.find(
    (f) => f.key === "step_free" && f.status !== "unknown" && f.value === true
  );
  const lift = place.facts.find(
    (f) => f.key === "lift" && f.status !== "unknown" && f.value === true
  );

  if (mbps) {
    highlights.push({
      icon: <Wifi className="h-3.5 w-3.5" aria-hidden="true" />,
      label: formatFactValue(mbps.value, mbps.unit),
    });
  }
  if (feeMin) {
    highlights.push({
      icon: <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />,
      label: `From ₹${feeMin.value}`,
    });
  }
  if (sockets) {
    highlights.push({
      icon: <Zap className="h-3.5 w-3.5" aria-hidden="true" />,
      label: `${sockets.value} working`,
    });
  }
  if (stepFree) {
    highlights.push({
      icon: <Accessibility className="h-3.5 w-3.5" aria-hidden="true" />,
      label: "Step-free",
    });
  }
  if (lift) {
    highlights.push({
      icon: <Accessibility className="h-3.5 w-3.5" aria-hidden="true" />,
      label: "Elevator",
    });
  }

  if (highlights.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {highlights.slice(0, 3).map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--cream)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--ink)]"
        >
          {item.icon}
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}

export function ExploreClient({
  initialPlaces,
  initialSavedIds,
  mode,
}: ExploreClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlQ = searchParams.get("q") ?? "";
  const urlType = (searchParams.get("type") ?? "") as "" | PlaceType;
  const urlFiltersRaw = searchParams.get("filters") ?? "";
  const urlFilters = urlFiltersRaw
    ? urlFiltersRaw.split(",").filter(Boolean)
    : [];
  const urlSort = (searchParams.get("sort") ?? "recommended") as
    | "recommended"
    | "verified_first"
    | "name";
  const urlSelected = searchParams.get("place");

  const [places, setPlaces] = useState<PlaceSummary[]>(initialPlaces);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set(initialSavedIds));
  const [selectedId, setSelectedId] = useState<string | null>(
    urlSelected ?? initialPlaces[0]?.id ?? null
  );
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [reportPlace, setReportPlace] = useState<PlaceSummary | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const queryParamsString = new URLSearchParams({
    ...(urlQ ? { q: urlQ } : {}),
    ...(urlType ? { type: urlType } : {}),
    ...(urlFiltersRaw ? { filters: urlFiltersRaw } : {}),
    sort: urlSort,
  }).toString();

  const requestKey = `${queryParamsString}#${refreshTick}`;
  const isInitialDefaultQuery =
    refreshTick === 0 && !urlQ && !urlType && !urlFiltersRaw && urlSort === "recommended";
  const loading = loadedKey !== null ? loadedKey !== requestKey : !isInitialDefaultQuery;

  const updateUrlParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (!v) params.delete(k);
        else params.set(k, v);
      }
      const qs = params.toString();
      router.replace(qs ? `/explore?${qs}` : "/explore", { scroll: false });
    },
    [router, searchParams]
  );

  // Fetch places whenever URL query params or refreshTick changes, cancelling stale requests.
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    async function load() {
      try {
        const res = await fetch(`/api/places?${queryParamsString}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setError(data?.error?.message ?? "Could not load places.");
          setLoadedKey(requestKey);
          return;
        }
        const items = (data.items ?? []) as PlaceSummary[];
        setError(null);
        setPlaces(items);
        setLoadedKey(requestKey);
        setSelectedId((prev) => {
          if (urlSelected && items.some((i) => i.id === urlSelected)) return urlSelected;
          if (prev && items.some((i) => i.id === prev)) return prev;
          return items[0]?.id ?? null;
        });
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError("Could not reach Travelerly right now. Check your connection and try again.");
        setLoadedKey(requestKey);
      }
    }

    void load();
    return () => controller.abort();
  }, [queryParamsString, requestKey, urlSelected]);

  function triggerRefresh() {
    setRefreshTick((t) => t + 1);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextQ = searchInputRef.current?.value.trim() ?? "";
    updateUrlParams({ q: nextQ || null });
  }

  function toggleFilter(filterId: string) {
    const next = new Set(urlFilters);
    if (next.has(filterId)) next.delete(filterId);
    else next.add(filterId);
    updateUrlParams({
      filters: next.size > 0 ? Array.from(next).join(",") : null,
    });
  }

  function clearAllFilters() {
    if (searchInputRef.current) searchInputRef.current.value = "";
    router.replace("/explore", { scroll: false });
  }

  function handleSelectPlace(id: string, openSheetOnSmall = false) {
    setSelectedId(id);
    updateUrlParams({ place: id });
    if (openSheetOnSmall && typeof window !== "undefined" && window.innerWidth < 1024) {
      setSheetOpen(true);
    }
  }

  async function handleToggleSave(placeId: string) {
    setSaveNotice(null);
    const alreadySaved = savedIds.has(placeId);
    const next = new Set(savedIds);
    if (alreadySaved) next.delete(placeId);
    else next.add(placeId);
    setSavedIds(next);

    try {
      const res = await fetch(`/api/me/saved/${placeId}`, {
        method: alreadySaved ? "DELETE" : "PUT",
      });
      if (!res.ok) {
        // Revert optimistic toggle
        setSavedIds(savedIds);
        const data = await res.json().catch(() => null);
        setSaveNotice(
          data?.error?.message ?? "Please sign in to save places."
        );
      }
    } catch {
      setSavedIds(savedIds);
      setSaveNotice("Could not update saved place. Check your connection.");
    }
  }

  const selectedPlace = places.find((p) => p.id === selectedId) ?? places[0] ?? null;
  const activeFilterCount =
    urlFilters.length + (urlType ? 1 : 0) + (urlQ ? 1 : 0);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-5 lg:px-6">
      {/* Desktop 3-column (sidebar is outside): Middle results column + Right map/detail column */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px]">
        {/* Middle Column */}
        <section className="min-w-0 space-y-5" aria-label="Explore places">
          {/* Page Header with faint palace line drawing */}
          <div className="relative overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--card)]/70 p-4 sm:p-5">
            <div className="relative z-10 flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
                <Compass className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1 className="font-heading text-[32px] font-bold leading-tight text-[var(--maroon)] sm:text-[36px]">
                  Explore Pune
                </h1>
                <p className="mt-0.5 text-[16px] text-[var(--ink-muted)]">
                  Verified local facts with source, date, and trust status.{" "}
                  {mode === "demo" ? "Demo seed dataset." : "Live Supabase data."}
                </p>
              </div>
            </div>
            <PalaceLineArt
              className="pointer-events-none absolute -bottom-1 right-2 hidden h-[76px] w-[260px] opacity-30 sm:block"
              stroke="#C99A42"
            />
          </div>

          {/* Search bar with maroon button */}
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="flex flex-col gap-2 sm:flex-row"
          >
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
              <input
                key={urlQ}
                ref={searchInputRef}
                type="search"
                defaultValue={urlQ}
                placeholder="Search doctors, WiFi, ramps, areas in Pune…"
                aria-label="Search places in Pune"
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--card)] pl-10 pr-3 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <Button type="submit" variant="maroon" size="lg" className="shrink-0">
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
          </form>

          {/* Filter panel with chips and "Clear all" */}
          <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--maroon)]">
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>Filter by known facts</span>
              </div>
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] px-2 text-[14px] font-semibold text-[var(--maroon)] hover:bg-[#EFE0BF] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Clear all
                </button>
              ) : null}
            </div>

            {/* Category pills */}
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Place category">
              {TYPE_OPTIONS.map((opt) => {
                const active = urlType === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      updateUrlParams({ type: opt.value || null })
                    }
                    className={cn(
                      "min-h-[44px] rounded-full border px-4 py-1.5 text-[14px] font-semibold transition-colors cursor-pointer",
                      active
                        ? "border-[var(--maroon)] bg-[var(--maroon)] text-[#FFF8EA]"
                        : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)] hover:bg-[#EFE0BF]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Known-fact filter chips */}
            <div
              className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3"
              role="group"
              aria-label="Verified and known facility filters"
            >
              {EXPLORE_FILTERS.map((chip) => {
                const active = urlFilters.includes(chip.id);
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleFilter(chip.id)}
                    title={chip.description}
                    className={cn(
                      "min-h-[44px] rounded-full border px-3.5 py-1.5 text-[14px] font-medium transition-colors cursor-pointer",
                      active
                        ? "border-[var(--green)] bg-[var(--green)] text-[#FFF8EA]"
                        : "border-[var(--border)] bg-white text-[var(--ink)] hover:bg-[#F5E7C8]"
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[13px] text-[var(--ink-muted)]">
              Places with <strong>Unknown</strong> status for a selected filter are
              excluded until checked.
            </p>
          </div>

          {saveNotice ? (
            <div
              role="status"
              className="rounded-[8px] border border-[var(--border)] bg-[var(--amber)]/50 px-4 py-2 text-[14px] text-[var(--ink)]"
            >
              {saveNotice}
            </div>
          ) : null}

          {/* Mobile/Tablet list vs map toggle */}
          <div className="flex items-center gap-2 lg:hidden">
            <Button
              type="button"
              variant={mobileView === "list" ? "maroon" : "outline"}
              className="flex-1"
              onClick={() => setMobileView("list")}
            >
              <ListIcon className="h-4 w-4" aria-hidden="true" />
              List ({places.length})
            </Button>
            <Button
              type="button"
              variant={mobileView === "map" ? "maroon" : "outline"}
              className="flex-1"
              onClick={() => setMobileView("map")}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              Map
            </Button>
          </div>

          {/* Mobile Map View */}
          {mobileView === "map" ? (
            <div className="lg:hidden">
              <ErrorBoundary title="Map could not load">
                <PlaceMap
                  places={places}
                  selectedId={selectedId}
                  onSelect={(id) => handleSelectPlace(id, true)}
                />
              </ErrorBoundary>
            </div>
          ) : null}

          {/* Result count and sort */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[15px] font-semibold text-[var(--ink)] tabular-nums">
              {loading
                ? "Updating results…"
                : `${places.length} ${places.length === 1 ? "place" : "places"} found`}
            </p>
            <label className="flex items-center gap-2 text-[14px] text-[var(--ink-muted)]">
              <span>Sort:</span>
              <select
                value={urlSort}
                onChange={(e) =>
                  updateUrlParams({ sort: e.target.value })
                }
                aria-label="Sort results"
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--card)] px-3 text-[14px] font-semibold text-[var(--ink)] cursor-pointer"
              >
                <option value="recommended">Recommended</option>
                <option value="verified_first">Verified first</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
          </div>

          {/* Place Cards List */}
          <div className={cn("space-y-4", mobileView === "map" && "hidden lg:block")}>
            {loading ? (
              <>
                <PlaceCardSkeleton />
                <PlaceCardSkeleton />
                <PlaceCardSkeleton />
              </>
            ) : error ? (
              <ErrorState message={error} onRetry={triggerRefresh} />
            ) : places.length === 0 ? (
              <EmptyState
                title="No matching places yet"
                message="No places match your search and known-fact filters. Try clearing filters — places marked Unknown stay hidden when filtering."
                actionLabel="Clear all filters"
                onAction={clearAllFilters}
              />
            ) : (
              places.map((place, idx) => {
                const isSelected = place.id === selectedPlace?.id;
                const isSaved = savedIds.has(place.id);

                return (
                  <MotionReveal key={place.id} index={idx}>
                  <article
                    className={cn(
                      "rounded-[16px] border bg-[var(--card)] p-4 transition-shadow min-w-0",
                      isSelected
                        ? "border-[var(--maroon)] ring-2 ring-[var(--gold)]/60 shadow-md"
                        : "border-[var(--border)] hover:shadow-sm"
                    )}
                  >
                    <div className="flex flex-col gap-4 sm:flex-row">
                      {/* Card photo/illustration */}
                      <div className="relative h-[156px] w-full shrink-0 overflow-hidden rounded-[12px] border border-[var(--border-subtle)] sm:h-[144px] sm:w-[176px]">
                        <PlaceCardIllustration
                          type={place.type}
                          className="h-full w-full object-cover"
                        />
                        {place.is_demo ? (
                          <div className="absolute left-2 top-2">
                            <DemoBadge />
                          </div>
                        ) : null}
                      </div>

                      {/* Card info */}
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--ink-muted)] truncate">
                                {PLACE_TYPE_LABELS[place.type]} · {place.city}
                              </p>
                              <h2 className="mt-0.5 font-heading text-[24px] font-bold leading-snug text-[var(--maroon)] break-words">
                                {place.name}
                              </h2>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleSave(place.id)}
                              aria-label={
                                isSaved
                                  ? `Remove ${place.name} from saved`
                                  : `Save ${place.name}`
                              }
                              aria-pressed={isSaved}
                              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--cream)] hover:bg-[#EFE0BF] cursor-pointer"
                            >
                              <Heart
                                className={cn(
                                  "h-5 w-5",
                                  isSaved
                                    ? "fill-[var(--maroon)] text-[var(--maroon)]"
                                    : "text-[var(--ink-muted)]"
                                )}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <StatusBadge status={place.overall_status} />
                          </div>

                          <FacilityChips place={place} />
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            onClick={() => handleSelectPlace(place.id, true)}
                          >
                            View details
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setReportPlace(place)}
                          >
                            Report a change
                          </Button>
                        </div>
                      </div>
                    </div>
                  </article>
                  </MotionReveal>
                );
              })
            )}
          </div>

          {/* Assistant bar ("Coming soon") */}
          <div className="gold-ornament-border flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[var(--card)] p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--cream)] text-[var(--maroon)] border border-[var(--border)]">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-[var(--ink)]">
                  Travelerly Assistant
                </p>
                <p className="text-[13px] text-[var(--ink-muted)]">
                  Ask questions backed only by verified facts — coming soon.
                </p>
              </div>
            </div>
            <span className="rounded-full border border-[var(--border)] bg-[var(--amber)]/45 px-3 py-1 text-[13px] font-semibold text-[var(--ink)]">
              Coming soon
            </span>
          </div>
        </section>

        {/* Right Column (Desktop 1024px+): Map + Selected Place Detail Panel */}
        <aside
          aria-label="Map and selected place details"
          className="hidden space-y-4 lg:block lg:sticky lg:top-[76px] lg:self-start"
        >
          <MapLegend />
          <ErrorBoundary title="Map could not load">
            <PlaceMap
              places={places}
              selectedId={selectedPlace?.id ?? null}
              onSelect={(id) => handleSelectPlace(id, false)}
            />
          </ErrorBoundary>

          {selectedPlace ? (
            <ErrorBoundary title="Place details unavailable">
              <PlaceDetailPanel
                place={selectedPlace}
                isSaved={savedIds.has(selectedPlace.id)}
                onToggleSave={handleToggleSave}
                onReportClick={(p) => setReportPlace(p)}
              />
            </ErrorBoundary>
          ) : null}
        </aside>
      </div>

      {/* Tablet & Mobile Detail Bottom Sheet */}
      <Dialog open={sheetOpen && Boolean(selectedPlace)} onOpenChange={setSheetOpen}>
        <DialogContent sheet="bottom" className="p-0 overflow-y-auto">
          <DialogTitle className="sr-only">
            {selectedPlace?.name ?? "Place details"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Verified facts, provenance, and actions for this place.
          </DialogDescription>
          {selectedPlace ? (
            <PlaceDetailPanel
              place={selectedPlace}
              isSaved={savedIds.has(selectedPlace.id)}
              onToggleSave={handleToggleSave}
              onReportClick={(p) => {
                setSheetOpen(false);
                setReportPlace(p);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Report Issue Dialog */}
      <Dialog
        open={Boolean(reportPlace)}
        onOpenChange={(open) => {
          if (!open) setReportPlace(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Report a change</DialogTitle>
          <DialogDescription>
            Help keep Pune facts accurate. Admins verify every report before
            anything public updates.
          </DialogDescription>
          {reportPlace ? (
            <div className="mt-4">
              <ReportForm
                place={reportPlace}
                onSuccess={() => {
                  // Refresh place list to ensure public fact remains unchanged while pending.
                  triggerRefresh();
                }}
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
