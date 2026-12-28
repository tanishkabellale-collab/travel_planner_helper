"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DemoSimulatorDisclosure } from "@/components/ui/DemoSimulatorDisclosure";
import { ListIcon, MapIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { ConnectivityCard } from "@/features/connectivity/components/ConnectivityCard";
import { ConnectivityFilters } from "@/features/connectivity/components/ConnectivityFilters";
import { ConnectivityGuides } from "@/features/connectivity/components/ConnectivityGuides";
import { ConnectivityMap } from "@/features/connectivity/components/ConnectivityMap";
import { ConnectivityOfficialPanel } from "@/features/connectivity/components/ConnectivityOfficialPanel";
import {
  isConnectivityFilter,
  PUNE_MAP_CENTER,
} from "@/features/connectivity/lib/connectivity-service";
import type {
  ConnectivityFilter,
  ConnectivityLocation,
  DemoConnectivityPlan,
  SpatialQueryEngine,
} from "@/features/connectivity/types";
import type { ApiResponse } from "@/types";

interface ConnectivityFinderProps {
  initialLocations: readonly ConnectivityLocation[];
  initialPlans: readonly DemoConnectivityPlan[];
  initialLocationsError: string | null;
  initialPlansError: string | null;
  initialSpatialEngine?: SpatialQueryEngine;
}

export function ConnectivityFinder({
  initialLocations,
  initialPlans,
  initialLocationsError,
  initialPlansError,
  initialSpatialEngine = "none",
}: ConnectivityFinderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get("q") ?? "";
  const rawType = searchParams.get("type");
  const initialFilter: ConnectivityFilter = isConnectivityFilter(rawType) ? rawType : "all";
  const initialSpot = searchParams.get("spot");
  const initialNearby = searchParams.get("nearby") === "1";

  const [query, setQuery] = useState(initialQuery);
  const [activeFilter, setActiveFilter] = useState<ConnectivityFilter>(initialFilter);
  const [nearbyMode, setNearbyMode] = useState(initialNearby);
  const [selectedId, setSelectedId] = useState<string | null>(initialSpot);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const [locations, setLocations] = useState<readonly ConnectivityLocation[]>(initialLocations);
  const [plans, setPlans] = useState<readonly DemoConnectivityPlan[]>(initialPlans);
  const [locationsError, setLocationsError] = useState<string | null>(initialLocationsError);
  const [plansError, setPlansError] = useState<string | null>(initialPlansError);
  const [spatialEngine, setSpatialEngine] = useState<SpatialQueryEngine>(initialSpatialEngine);
  const [isLoading, setIsLoading] = useState(false);

  const isFirstMount = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const effectiveSelectedId = useMemo(() => {
    if (!selectedId) {
      return null;
    }
    const matched = locations.find((spot) => spot.id === selectedId || spot.slug === selectedId);
    return matched ? matched.id : null;
  }, [locations, selectedId]);

  const syncUrl = useCallback(
    (
      nextQuery: string,
      nextFilter: ConnectivityFilter,
      nextSpotId: string | null,
      nextNearby: boolean,
    ) => {
      const params = new URLSearchParams();
      const trimmed = nextQuery.trim();
      if (trimmed) {
        params.set("q", trimmed);
      }
      if (nextFilter !== "all") {
        params.set("type", nextFilter);
      }
      if (nextSpotId) {
        params.set("spot", nextSpotId);
      }
      if (nextNearby) {
        params.set("nearby", "1");
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const fetchLocationsFromApi = useCallback(
    async (nextQuery: string, nextFilter: ConnectivityFilter, nextNearby: boolean) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setLocationsError(null);

      try {
        const params = new URLSearchParams();
        if (nextQuery.trim()) {
          params.set("q", nextQuery.trim());
        }
        if (nextFilter !== "all") {
          params.set("type", nextFilter);
        }
        if (nextNearby) {
          params.set("lat", String(PUNE_MAP_CENTER.lat));
          params.set("lng", String(PUNE_MAP_CENTER.lng));
          params.set("radius", "15000");
        }

        const qs = params.toString();
        const response = await fetch(qs ? `/api/connectivity?${qs}` : "/api/connectivity", {
          signal: controller.signal,
          cache: "no-store",
        });
        const payload = (await response.json()) as ApiResponse<{
          locations: ConnectivityLocation[];
          spatialEngine: SpatialQueryEngine;
        }>;

        if (!response.ok || !payload.ok) {
          const message = payload.ok
            ? "Unable to load connectivity locations."
            : payload.error.message;
          setLocationsError(message);
          setLocations([]);
          return;
        }

        setLocations(payload.data.locations);
        setSpatialEngine(payload.data.spatialEngine);
      } catch (error) {
        if ((error as { name?: string }).name === "AbortError") {
          return;
        }
        setLocationsError("Unable to reach the connectivity service. Please try again.");
        setLocations([]);
      } finally {
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  const fetchPlansFromApi = useCallback(async () => {
    setPlansError(null);
    try {
      const response = await fetch("/api/connectivity/plans", { cache: "no-store" });
      const payload = (await response.json()) as ApiResponse<{
        plans: DemoConnectivityPlan[];
      }>;
      if (!response.ok || !payload.ok) {
        setPlansError(payload.ok ? "Unable to load connectivity plans." : payload.error.message);
        return;
      }
      setPlans(payload.data.plans);
    } catch {
      setPlansError("Unable to reach the connectivity plans service.");
    }
  }, []);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void fetchLocationsFromApi(query, activeFilter, nearbyMode);
    }, 200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, activeFilter, nearbyMode, fetchLocationsFromApi]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  function handleQueryChange(value: string) {
    setQuery(value);
    syncUrl(value, activeFilter, effectiveSelectedId, nearbyMode);
  }

  function handleFilterChange(filter: ConnectivityFilter) {
    setActiveFilter(filter);
    syncUrl(query, filter, effectiveSelectedId, nearbyMode);
  }

  function handleToggleNearby() {
    const next = !nearbyMode;
    setNearbyMode(next);
    syncUrl(query, activeFilter, effectiveSelectedId, next);
  }

  function handleSelectFromList(id: string) {
    setSelectedId(id);
    syncUrl(query, activeFilter, id, nearbyMode);
  }

  function handleSelectFromMap(id: string) {
    setSelectedId(id);
    syncUrl(query, activeFilter, id, nearbyMode);
    const cardElement = document.getElementById(`spot-card-${id}`);
    cardElement?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function handleResetFilters() {
    setQuery("");
    setActiveFilter("all");
    setNearbyMode(false);
    setSelectedId(null);
    router.replace(pathname, { scroll: false });
  }

  function handleRetryLocations() {
    void fetchLocationsFromApi(query, activeFilter, nearbyMode);
  }

  return (
    <div className="space-y-8">
      <ConnectivityOfficialPanel />

      <DemoSimulatorDisclosure
        title="Demo Simulator: Simulated Hotspots, Speeds & Recharge Plans"
        description="Live street-level coverage, real-time PM-WANI hotspot uptime, and official telecom circle tariffs are unavailable via open APIs. Expand only if you want to explore simulated Pune sample data."
      >
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
        >
          <p className="text-navy-brand">
            <span className="font-semibold">Demo Mode:</span> Connectivity information is sample
            data for demonstration purposes.
          </p>
          <Badge variant="amber">Simulated Data</Badge>
        </div>

        <div className="space-y-3">
          <ConnectivityFilters
            query={query}
            onQueryChange={handleQueryChange}
            activeFilter={activeFilter}
            onFilterChange={handleFilterChange}
            totalCount={locations.length}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              aria-pressed={nearbyMode}
              onClick={handleToggleNearby}
              className={[
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                nearbyMode
                  ? "border-navy-brand bg-navy-brand text-white"
                  : "border-border-subtle bg-surface-elevated text-text-primary hover:bg-surface-muted",
              ].join(" ")}
            >
              <span>
                {nearbyMode
                  ? "Sorted by distance from Pune center (15 km)"
                  : "Sort nearest to Pune center"}
              </span>
            </button>

            {nearbyMode && spatialEngine !== "none" ? (
              <span className="font-mono text-xs text-text-muted">
                Spatial engine: {spatialEngine}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 lg:hidden">
          <span className="text-xs font-medium text-text-muted">View mode</span>
          <fieldset
            aria-label="Toggle map or list view"
            className="m-0 inline-flex rounded-xl border border-border-subtle bg-surface-elevated p-1"
          >
            <button
              type="button"
              aria-pressed={mobileView === "list"}
              onClick={() => setMobileView("list")}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mobileView === "list"
                  ? "bg-navy-brand text-white"
                  : "text-text-muted hover:text-text-primary",
              ].join(" ")}
            >
              <ListIcon className="h-3.5 w-3.5" />
              <span>List ({locations.length})</span>
            </button>

            <button
              type="button"
              aria-pressed={mobileView === "map"}
              onClick={() => setMobileView("map")}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mobileView === "map"
                  ? "bg-navy-brand text-white"
                  : "text-text-muted hover:text-text-primary",
              ].join(" ")}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Map</span>
            </button>
          </fieldset>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div
            className={[
              "lg:sticky lg:top-20 lg:col-span-6 xl:col-span-7",
              mobileView === "map" ? "block" : "hidden lg:block",
            ].join(" ")}
          >
            <ConnectivityMap
              locations={locations}
              selectedId={effectiveSelectedId}
              onSelect={handleSelectFromMap}
            />
            <p className="mt-2 text-xs text-text-muted">
              Click any marker to highlight its connectivity card, or choose a card to center the
              map.
            </p>
          </div>

          <div
            className={[
              "space-y-4 lg:col-span-6 xl:col-span-5",
              mobileView === "list" ? "block" : "hidden lg:block",
            ].join(" ")}
          >
            {isLoading ? (
              <LoadingState label="Loading connectivity locations from Supabase" rows={4} />
            ) : locationsError ? (
              <ErrorState
                title="Connectivity database unavailable"
                message={locationsError}
                onRetry={handleRetryLocations}
              />
            ) : locations.length === 0 ? (
              <EmptyState
                title="No matching connectivity locations"
                description="Try searching another Pune area (such as Koregaon Park, Baner, Viman Nagar, or Camp) or switch the active filter back to All."
                actionLabel="Reset filters"
                onAction={handleResetFilters}
              />
            ) : (
              <div className="space-y-4 lg:max-h-[620px] lg:overflow-y-auto lg:pr-1">
                {locations.map((spot) => (
                  <ConnectivityCard
                    key={spot.id}
                    spot={spot}
                    isSelected={spot.id === effectiveSelectedId}
                    onSelect={handleSelectFromList}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <ConnectivityGuides
          plans={plans}
          activeFilter={activeFilter}
          plansError={plansError}
          onRetryPlans={() => void fetchPlansFromApi()}
        />
      </DemoSimulatorDisclosure>
    </div>
  );
}
