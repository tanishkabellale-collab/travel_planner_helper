"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ListIcon, MapIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { LocalPicksCard } from "@/features/localpicks/components/LocalPicksCard";
import { LocalPicksDetailModal } from "@/features/localpicks/components/LocalPicksDetailModal";
import { LocalPicksFilters } from "@/features/localpicks/components/LocalPicksFilters";
import { LocalPicksHostPanel } from "@/features/localpicks/components/LocalPicksHostPanel";
import { LocalPicksMapCanvas } from "@/features/localpicks/components/LocalPicksMapCanvas";
import { LocalPicksSafetyBanner } from "@/features/localpicks/components/LocalPicksSafetyBanner";
import {
  DEFAULT_LOCALPICKS_ORIGIN,
  getLocalPickStateCenter,
  LOCALPICKS_DEMO_CLOCK_ISO,
  LOCALPICKS_SUPPORTED_STATES,
} from "@/features/localpicks/lib/localpicks-constants";
import {
  createLocalPickUrlController,
  SequentialRequestTracker,
} from "@/features/localpicks/lib/localpicks-explorer-state";
import { getLocalPickAreaPreset } from "@/features/localpicks/lib/localpicks-validation";
import type {
  LocalPickCatalogResponse,
  LocalPickCrowdLevel,
  LocalPickDatasetFilter,
  LocalPickPreferencesInput,
  LocalPickPreferencesRecord,
  LocalPickSavedExperienceItem,
  LocalPickStateFilter,
} from "@/features/localpicks/types";
import type { ApiResponse } from "@/types";

interface LocalPicksExplorerProps {
  initialData: LocalPickCatalogResponse | null;
  initialError: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

function parseTagIdsParam(raw: string | null): number[] {
  if (!raw) return [];
  const ids: number[] = [];
  for (const part of raw.split(",")) {
    const parsed = Number(part.trim());
    if (Number.isInteger(parsed) && parsed > 0 && !ids.includes(parsed)) {
      ids.push(parsed);
    }
  }
  return ids;
}

function parseCrowdParam(raw: string | null): LocalPickCrowdLevel {
  const normalized = (raw ?? "low").trim().toLowerCase();
  if (normalized === "moderate" || normalized === "high") {
    return normalized;
  }
  return "low";
}

export function LocalPicksExplorer({
  initialData,
  initialError,
  isAuthenticated,
  isAdmin,
}: LocalPicksExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Derive URL-first filter state
  const currentQueryString = searchParams.toString();
  const urlQuery = searchParams.get("q") ?? "";
  const urlArea = searchParams.get("area") ?? "all";
  const urlCategory = searchParams.get("category") ?? "all";
  const urlTagsRaw = searchParams.get("tags") ?? "";
  const urlMaxBudget = searchParams.get("maxBudget") ?? "";
  const urlMaxDuration = searchParams.get("maxDuration") ?? "";
  const urlCrowd = parseCrowdParam(searchParams.get("crowd"));
  const urlVerifiedOnly =
    searchParams.get("verifiedOnly") === "true" || searchParams.get("verifiedOnly") === "1";
  const urlRadius = searchParams.get("radius") ?? "all";
  const urlLat = searchParams.get("lat");
  const urlLng = searchParams.get("lng");
  const urlAsOf = searchParams.get("asOf");
  const rawUrlState = (searchParams.get("state") ?? "all").trim().toLowerCase();
  const urlState: LocalPickStateFilter = LOCALPICKS_SUPPORTED_STATES.some(
    (s) => s.id === rawUrlState,
  )
    ? (rawUrlState as LocalPickStateFilter)
    : "all";
  const rawUrlDataset = (searchParams.get("dataset") ?? "official").trim().toLowerCase();
  const urlDataset: LocalPickDatasetFilter =
    rawUrlDataset === "demo" || rawUrlDataset === "all" ? rawUrlDataset : "official";

  const selectedTagIds = useMemo(() => parseTagIdsParam(urlTagsRaw), [urlTagsRaw]);
  const useDemoClock = Boolean(urlAsOf && urlAsOf.trim().length > 0);

  // Local text/numeric input buffers synced downward from URL on external navigation
  const [queryInput, setQueryInput] = useState(urlQuery);
  const [budgetInput, setBudgetInput] = useState(urlMaxBudget);

  useEffect(() => {
    setQueryInput(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    setBudgetInput(urlMaxBudget);
  }, [urlMaxBudget]);

  // Explorer data & UI state
  const [catalog, setCatalog] = useState<LocalPickCatalogResponse | null>(initialData);
  const [error, setError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialData?.experiences[0]?.id ?? null,
  );
  const [detailId, setDetailId] = useState<number | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  // Geolocation, preferences & bookmarks state
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [prefsStatusMessage, setPrefsStatusMessage] = useState<string | null>(null);
  const [isPrefsBusy, setIsPrefsBusy] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<number>>(() => new Set());
  const [busySaveId, setBusySaveId] = useState<number | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const [urlController] = useState(() =>
    createLocalPickUrlController({
      pathname,
      initialSearch: currentQueryString,
      delayMs: 260,
      replaceUrl: (url) => routerRef.current.replace(url, { scroll: false }),
    }),
  );

  // Clean up any pending search/budget debounce timers on unmount
  useEffect(() => () => urlController.cancelPendingTimers(), [urlController]);

  // Keep inputs & controller in sync on Browser Back/Forward navigations
  useEffect(() => {
    urlController.syncExternalSearch(currentQueryString);
  }, [currentQueryString, urlController]);

  const isFirstMount = useRef(true);
  const hasInitialPayloadRef = useRef(initialData !== null || initialError !== null);
  const requestTrackerRef = useRef(new SequentialRequestTracker());
  const catalogAbortRef = useRef<AbortController | null>(null);

  const fetchCatalog = useCallback(async (qs: string) => {
    catalogAbortRef.current?.abort();
    const controller = new AbortController();
    catalogAbortRef.current = controller;
    const requestId = requestTrackerRef.current.begin();

    setIsLoading(true);
    setError(null);
    try {
      const url = qs ? `/api/localpicks?${qs}` : "/api/localpicks";
      const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
      const body = (await res.json()) as ApiResponse<LocalPickCatalogResponse>;

      if (controller.signal.aborted || !requestTrackerRef.current.isLatest(requestId)) {
        return;
      }

      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to load Local Picks." : body.error.message);
      }

      setCatalog(body.data);
      setSelectedId((prev) => {
        if (prev !== null && body.data.experiences.some((item) => item.id === prev)) {
          return prev;
        }
        return body.data.experiences[0]?.id ?? null;
      });
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        controller.signal.aborted ||
        !requestTrackerRef.current.isLatest(requestId)
      ) {
        return;
      }
      setError(err instanceof Error ? err.message : "Unable to load Local Picks.");
    } finally {
      if (requestTrackerRef.current.isLatest(requestId)) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      if (hasInitialPayloadRef.current) {
        return;
      }
    }

    void fetchCatalog(currentQueryString);
  }, [currentQueryString, fetchCatalog]);

  useEffect(() => () => catalogAbortRef.current?.abort(), []);

  // Fetch authenticated user's saved experience IDs
  useEffect(() => {
    if (!isAuthenticated) {
      setSavedIds(new Set());
      return;
    }

    const controller = new AbortController();
    void (async () => {
      try {
        const res = await fetch("/api/localpicks/saved", {
          signal: controller.signal,
          cache: "no-store",
        });
        const body = (await res.json()) as ApiResponse<{
          saved: LocalPickSavedExperienceItem[];
        }>;
        if (res.ok && body.ok) {
          setSavedIds(new Set(body.data.saved.map((item) => item.experienceId)));
        }
      } catch {
        // Non-blocking: HostPanel surfaces explicit errors on saved tab
      }
    })();

    return () => controller.abort();
  }, [isAuthenticated]);

  const handleQueryInputChange = useCallback(
    (value: string) => {
      setQueryInput(value);
      urlController.scheduleQuery(value);
    },
    [urlController],
  );

  const handleBudgetInputChange = useCallback(
    (value: string) => {
      setBudgetInput(value);
      urlController.scheduleBudget(value);
    },
    [urlController],
  );

  const handleToggleSave = useCallback(
    async (experienceId: number) => {
      setSaveFeedback(null);
      if (!isAuthenticated) {
        setSaveFeedback("Sign in to save or manage Local Picks bookmarks.");
        return;
      }

      const currentlySaved = savedIds.has(experienceId);
      setBusySaveId(experienceId);
      try {
        const res = await fetch(
          currentlySaved
            ? `/api/localpicks/saved?experienceId=${experienceId}`
            : "/api/localpicks/saved",
          currentlySaved
            ? { method: "DELETE" }
            : {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ experienceId }),
              },
        );
        const body = (await res.json()) as ApiResponse<unknown>;
        if (!res.ok || !body.ok) {
          throw new Error(body.ok ? "Unable to update bookmark." : body.error.message);
        }
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (currentlySaved) {
            next.delete(experienceId);
          } else {
            next.add(experienceId);
          }
          return next;
        });
      } catch (err) {
        setSaveFeedback(err instanceof Error ? err.message : "Unable to update bookmark.");
      } finally {
        setBusySaveId(null);
      }
    },
    [isAuthenticated, savedIds],
  );

  const handleUnsaveFromPanel = useCallback(
    async (experienceId: number) => {
      if (!savedIds.has(experienceId)) return;
      await handleToggleSave(experienceId);
    },
    [handleToggleSave, savedIds],
  );

  const handleUseMyLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoMessage("Browser geolocation is unavailable on this device.");
      return;
    }

    setGeoMessage("Requesting approximate coordinates...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        urlController.updateImmediate((next) => {
          next.set("lat", String(lat));
          next.set("lng", String(lng));
        });
        setGeoMessage(`Using your location (${lat.toFixed(3)}, ${lng.toFixed(3)}) for distance.`);
      },
      (geoErr) => {
        setGeoMessage(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? "Location permission denied. Using area preset center instead."
            : "Unable to read location right now. Using area preset center.",
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    );
  }, [urlController]);

  const handleLoadPreferences = useCallback(async () => {
    if (!isAuthenticated) {
      setPrefsStatusMessage("Sign in to load saved preferences.");
      return;
    }
    urlController.cancelPendingTimers();
    setIsPrefsBusy(true);
    setPrefsStatusMessage(null);
    try {
      const res = await fetch("/api/localpicks/preferences", { cache: "no-store" });
      const body = (await res.json()) as ApiResponse<{
        preferences: LocalPickPreferencesRecord;
      }>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to load preferences." : body.error.message);
      }
      const prefs = body.data.preferences;
      setQueryInput(urlQuery);
      setBudgetInput(prefs.maxBudgetInr !== null ? String(prefs.maxBudgetInr) : "");
      urlController.applyPreferences(prefs);
      setPrefsStatusMessage("Loaded saved preferences.");
    } catch (err) {
      setPrefsStatusMessage(
        err instanceof Error ? err.message : "Unable to load saved preferences.",
      );
    } finally {
      setIsPrefsBusy(false);
    }
  }, [isAuthenticated, urlController, urlQuery]);

  const handleSavePreferences = useCallback(async () => {
    if (!isAuthenticated) {
      setPrefsStatusMessage("Sign in to save preferences.");
      return;
    }
    setIsPrefsBusy(true);
    setPrefsStatusMessage(null);
    try {
      const parsedBudget =
        urlMaxBudget.trim() !== "" && Number.isFinite(Number(urlMaxBudget))
          ? Number(urlMaxBudget)
          : null;
      const parsedDuration =
        urlMaxDuration.trim() !== "" && Number.isInteger(Number(urlMaxDuration))
          ? Number(urlMaxDuration)
          : null;
      const parsedRadius =
        urlRadius !== "all" && Number.isFinite(Number(urlRadius)) ? Number(urlRadius) : 25_000;

      const payload: LocalPickPreferencesInput = {
        preferredCity: "Pune",
        preferredArea: urlArea === "all" ? null : urlArea,
        preferredTagIds: selectedTagIds,
        maxBudgetInr: parsedBudget,
        maxDurationMin: parsedDuration,
        crowdPreference: urlCrowd,
        verifiedOnly: urlVerifiedOnly,
        radiusMeters: parsedRadius,
      };

      const res = await fetch("/api/localpicks/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as ApiResponse<{
        preferences: LocalPickPreferencesRecord;
      }>;
      if (!res.ok || !body.ok) {
        throw new Error(body.ok ? "Unable to save preferences." : body.error.message);
      }
      setPrefsStatusMessage("Preferences saved to your account.");
    } catch (err) {
      setPrefsStatusMessage(err instanceof Error ? err.message : "Unable to save preferences.");
    } finally {
      setIsPrefsBusy(false);
    }
  }, [
    isAuthenticated,
    selectedTagIds,
    urlArea,
    urlCrowd,
    urlMaxBudget,
    urlMaxDuration,
    urlRadius,
    urlVerifiedOnly,
  ]);

  const handleResetFilters = useCallback(() => {
    urlController.reset();
    setQueryInput("");
    setBudgetInput("");
    setGeoMessage(null);
    setPrefsStatusMessage(null);
  }, [urlController]);

  // Map origin coordinates follow URL lat/lng if provided, then explicit area preset, then selected state center (never universal Pune)
  const stateCenter = getLocalPickStateCenter(urlState);
  const preset = urlArea !== "all" ? getLocalPickAreaPreset(urlArea) : null;
  const originLat =
    urlLat !== null && Number.isFinite(Number(urlLat))
      ? Number(urlLat)
      : (preset?.lat ?? stateCenter.lat ?? DEFAULT_LOCALPICKS_ORIGIN.lat);
  const originLng =
    urlLng !== null && Number.isFinite(Number(urlLng))
      ? Number(urlLng)
      : (preset?.lng ?? stateCenter.lng ?? DEFAULT_LOCALPICKS_ORIGIN.lng);

  const experiences = catalog?.experiences ?? [];
  const categories = catalog?.categories ?? [];
  const tags = catalog?.tags ?? [];
  const areas = catalog?.areas ?? [];
  const hasOfficialRecords = experiences.some((exp) => exp.dataStatus === "verified");
  const hasDemoRecords = experiences.some((exp) => exp.isDemo || exp.isSynthetic);

  return (
    <div className="space-y-6">
      <LocalPicksSafetyBanner
        spatialEngine={catalog?.spatialEngine ?? "haversine_fallback"}
        evaluatedAt={catalog?.evaluatedAt ?? LOCALPICKS_DEMO_CLOCK_ISO}
        hasOfficialRecords={hasOfficialRecords}
        hasDemoRecords={hasDemoRecords}
      />

      {/* State & Dataset Scope Bar (URL-first, strictly scoped to LocalPicks) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:flex-row sm:items-center sm:justify-between">
        <fieldset className="m-0 flex flex-wrap gap-1.5 border-0 p-0">
          <legend className="sr-only">Filter Local Experiences by Indian state</legend>
          {LOCALPICKS_SUPPORTED_STATES.map((st) => {
            const active = urlState === st.id;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  urlController.updateImmediate((next) => {
                    if (st.id === "all") {
                      next.delete("state");
                    } else {
                      next.set("state", st.id);
                    }
                    next.delete("area");
                    next.delete("lat");
                    next.delete("lng");
                  });
                }}
                className={[
                  "min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  active
                    ? "border-navy-brand bg-navy-brand text-white"
                    : "border-border-subtle bg-surface text-text-primary hover:border-accent",
                ].join(" ")}
              >
                {st.label}
              </button>
            );
          })}
        </fieldset>

        <fieldset className="m-0 flex shrink-0 items-center gap-1.5 border-0 p-0">
          <legend className="sr-only">Select official or synthetic demo dataset</legend>
          {(["official", "demo", "all"] as const).map((mode) => {
            const active = urlDataset === mode;
            const label = mode === "official" ? "Official" : mode === "demo" ? "Demo" : "All";
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  urlController.updateImmediate((next) => {
                    if (mode === "official") {
                      next.delete("dataset");
                    } else {
                      next.set("dataset", mode);
                    }
                  });
                }}
                className={[
                  "min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                  active
                    ? "border-accent bg-accent text-white"
                    : "border-border-subtle bg-surface text-text-muted hover:text-text-primary",
                ].join(" ")}
              >
                {label}
              </button>
            );
          })}
        </fieldset>
      </div>

      <LocalPicksFilters
        query={queryInput}
        area={urlArea}
        categorySlug={urlCategory}
        selectedTagIds={selectedTagIds}
        maxBudget={budgetInput}
        maxDuration={urlMaxDuration}
        crowdPreference={urlCrowd}
        verifiedOnly={urlVerifiedOnly}
        radius={urlRadius}
        useDemoClock={useDemoClock}
        categories={categories}
        tags={tags}
        areas={areas}
        isAuthenticated={isAuthenticated}
        geoMessage={geoMessage}
        prefsStatusMessage={prefsStatusMessage}
        isPrefsBusy={isPrefsBusy}
        onQueryChange={handleQueryInputChange}
        onAreaChange={(value) => {
          urlController.updateImmediate((next) => {
            if (value === "all") {
              next.delete("area");
            } else {
              next.set("area", value);
            }
            next.delete("lat");
            next.delete("lng");
          });
          setGeoMessage(null);
        }}
        onCategoryChange={(value) =>
          urlController.updateImmediate((next) => {
            if (value === "all") {
              next.delete("category");
            } else {
              next.set("category", value);
            }
          })
        }
        onToggleTag={(tagId) =>
          urlController.updateImmediate((next) => {
            const exists = selectedTagIds.includes(tagId);
            const updated = exists
              ? selectedTagIds.filter((id) => id !== tagId)
              : [...selectedTagIds, tagId];
            if (updated.length > 0) {
              next.set("tags", updated.join(","));
            } else {
              next.delete("tags");
            }
          })
        }
        onMaxBudgetChange={handleBudgetInputChange}
        onMaxDurationChange={(value) =>
          urlController.updateImmediate((next) => {
            if (value) {
              next.set("maxDuration", value);
            } else {
              next.delete("maxDuration");
            }
          })
        }
        onCrowdChange={(value) =>
          urlController.updateImmediate((next) => {
            if (value === "low") {
              next.delete("crowd");
            } else {
              next.set("crowd", value);
            }
          })
        }
        onVerifiedOnlyChange={(checked) =>
          urlController.updateImmediate((next) => {
            if (checked) {
              next.set("verifiedOnly", "true");
            } else {
              next.delete("verifiedOnly");
            }
          })
        }
        onRadiusChange={(value) =>
          urlController.updateImmediate((next) => {
            if (value === "all") {
              next.delete("radius");
            } else {
              next.set("radius", value);
            }
          })
        }
        onToggleDemoClock={(checked) =>
          urlController.updateImmediate((next) => {
            if (checked) {
              next.set("asOf", LOCALPICKS_DEMO_CLOCK_ISO);
            } else {
              next.delete("asOf");
            }
          })
        }
        onUseMyLocation={handleUseMyLocation}
        onLoadPreferences={() => void handleLoadPreferences()}
        onSavePreferences={() => void handleSavePreferences()}
        onReset={handleResetFilters}
      />

      {saveFeedback ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          <span>{saveFeedback}</span>
          <button
            type="button"
            onClick={() => setSaveFeedback(null)}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Mobile List/Map Toggle & Result Count Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="navy" className="font-mono tabular-nums">
            {experiences.length} {experiences.length === 1 ? "experience" : "experiences"}
          </Badge>
          {isLoading ? <Badge variant="muted">Updating ranking...</Badge> : null}
        </div>

        <div className="inline-flex rounded-xl border border-border-subtle bg-surface-elevated p-1 lg:hidden">
          <Button
            type="button"
            size="sm"
            variant={mobileView === "list" ? "primary" : "ghost"}
            onClick={() => setMobileView("list")}
            aria-pressed={mobileView === "list"}
          >
            <ListIcon className="h-4 w-4" />
            List
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mobileView === "map" ? "primary" : "ghost"}
            onClick={() => setMobileView("map")}
            aria-pressed={mobileView === "map"}
          >
            <MapIcon className="h-4 w-4" />
            Map
          </Button>
        </div>
      </div>

      {error ? (
        <ErrorState
          title="Local Picks data unavailable"
          message={error}
          onRetry={() => void fetchCatalog(currentQueryString)}
        />
      ) : isLoading && !catalog ? (
        <LoadingState label="Loading Local Experiences" rows={5} />
      ) : experiences.length === 0 ? (
        <EmptyState
          title="No Local Experiences match these filters"
          description={
            urlDataset === "official"
              ? "No officially verified records matched the selected state or filters. Safar Go does not silently fall back to synthetic demo data."
              : "Try broadening your state, budget, duration, radius, or verification filters."
          }
          actionLabel="Reset filters"
          onAction={handleResetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div
            className={
              mobileView === "map" ? "block lg:col-span-5" : "hidden lg:block lg:col-span-5"
            }
          >
            <div className="lg:sticky lg:top-20">
              <LocalPicksMapCanvas
                experiences={experiences}
                originLat={originLat}
                originLng={originLng}
                selectedId={selectedId}
                onSelect={(id) => {
                  setSelectedId(id);
                }}
                heightClass="h-[380px] sm:h-[460px] lg:h-[640px]"
              />
            </div>
          </div>

          <div
            className={
              mobileView === "list"
                ? "block space-y-4 lg:col-span-7"
                : "hidden lg:block lg:col-span-7 lg:space-y-4"
            }
          >
            {experiences.map((experience) => (
              <LocalPicksCard
                key={experience.id}
                experience={experience}
                isSelected={selectedId === experience.id}
                isSaved={savedIds.has(experience.id)}
                isSaveBusy={busySaveId === experience.id}
                onSelect={(id) => setSelectedId(id)}
                onOpenDetail={(id) => {
                  setSelectedId(id);
                  setDetailId(id);
                }}
                onToggleSave={(id) => void handleToggleSave(id)}
              />
            ))}
          </div>
        </div>
      )}

      <LocalPicksHostPanel
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        savedIds={savedIds}
        onSelectExperience={(id) => {
          setSelectedId(id);
          setDetailId(id);
        }}
        onUnsave={handleUnsaveFromPanel}
      />

      <LocalPicksDetailModal
        experienceId={detailId}
        queryString={currentQueryString}
        isAuthenticated={isAuthenticated}
        onClose={() => setDetailId(null)}
        onDataUpdated={() => void fetchCatalog(currentQueryString)}
      />
    </div>
  );
}
