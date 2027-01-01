"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DemoSimulatorDisclosure } from "@/components/ui/DemoSimulatorDisclosure";
import { ListIcon, MapIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { CountryPlugGuideSection } from "@/features/powermap/components/CountryPlugGuideSection";
import { PowerMapCanvas } from "@/features/powermap/components/PowerMapCanvas";
import { PowerMapCard } from "@/features/powermap/components/PowerMapCard";
import { PowerMapFilters } from "@/features/powermap/components/PowerMapFilters";
import { PowerMapVerifiedPanel } from "@/features/powermap/components/PowerMapVerifiedPanel";
import {
  isAccessFilter,
  isPortFilter,
  isStatusFilter,
  POWERMAP_CENTER,
} from "@/features/powermap/lib/powermap-service";
import type {
  ChargingAccessFilter,
  ChargingPortFilter,
  ChargingStatusFilter,
  CountryPlugGuide,
  PowerMapLocation,
  SpatialQueryEngine,
} from "@/features/powermap/types";
import type { ApiResponse } from "@/types";

interface PowerMapExplorerProps {
  initialLocations: readonly PowerMapLocation[];
  initialGuides: readonly CountryPlugGuide[];
  initialLocationsError: string | null;
  initialGuidesError: string | null;
  initialSpatialEngine?: SpatialQueryEngine;
}

export function PowerMapExplorer({
  initialLocations,
  initialGuides,
  initialLocationsError,
  initialGuidesError,
  initialSpatialEngine = "none",
}: PowerMapExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const rawPort = searchParams.get("port");
  const rawAccess = searchParams.get("access");
  const rawStatus = searchParams.get("status");

  const [portFilter, setPortFilter] = useState<ChargingPortFilter>(
    isPortFilter(rawPort) ? rawPort : "all",
  );
  const [accessFilter, setAccessFilter] = useState<ChargingAccessFilter>(
    isAccessFilter(rawAccess) ? rawAccess : "all",
  );
  const [statusFilter, setStatusFilter] = useState<ChargingStatusFilter>(
    isStatusFilter(rawStatus) ? rawStatus : "all",
  );
  const [nearbyActive, setNearbyActive] = useState(searchParams.get("nearby") === "1");
  const [nearbyCoords, setNearbyCoords] = useState<{ lat: number; lng: number }>(() => {
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));
    if (Number.isFinite(lat) && Number.isFinite(lng) && searchParams.has("lat")) {
      return { lat, lng };
    }
    return { lat: POWERMAP_CENTER.lat, lng: POWERMAP_CENTER.lng };
  });
  const [nearbyLabel, setNearbyLabel] = useState<string | null>(
    searchParams.get("nearby") === "1" ? "Near Pune Center (15 km)" : null,
  );
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get("spot"));
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const [locations, setLocations] = useState<readonly PowerMapLocation[]>(initialLocations);
  const [locationsError, setLocationsError] = useState<string | null>(initialLocationsError);
  const [spatialEngine, setSpatialEngine] = useState<SpatialQueryEngine>(initialSpatialEngine);
  const [isLoading, setIsLoading] = useState(false);

  const isFirstMount = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const effectiveSelectedId = useMemo(() => {
    if (!selectedId) return null;
    const match = locations.find((spot) => spot.id === selectedId || spot.slug === selectedId);
    return match ? match.id : null;
  }, [locations, selectedId]);

  const syncUrl = useCallback(
    (next: {
      query: string;
      port: ChargingPortFilter;
      access: ChargingAccessFilter;
      status: ChargingStatusFilter;
      spotId: string | null;
      nearby: boolean;
      coords: { lat: number; lng: number };
    }) => {
      const params = new URLSearchParams(searchParams.toString());
      const setOrDelete = (key: string, value: string | null) => {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      };

      setOrDelete("q", next.query.trim() || null);
      setOrDelete("port", next.port !== "all" ? next.port : null);
      setOrDelete("access", next.access !== "all" ? next.access : null);
      setOrDelete("status", next.status !== "all" ? next.status : null);
      setOrDelete("spot", next.spotId);
      if (next.nearby) {
        params.set("nearby", "1");
        params.set("lat", next.coords.lat.toFixed(4));
        params.set("lng", next.coords.lng.toFixed(4));
      } else {
        params.delete("nearby");
        params.delete("lat");
        params.delete("lng");
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const fetchLocationsFromApi = useCallback(
    async (
      nextQuery: string,
      nextPort: ChargingPortFilter,
      nextAccess: ChargingAccessFilter,
      nextStatus: ChargingStatusFilter,
      nextNearby: boolean,
      coords: { lat: number; lng: number },
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setLocationsError(null);

      try {
        const params = new URLSearchParams({ dataset: "demo" });
        if (nextQuery.trim()) params.set("q", nextQuery.trim());
        if (nextPort !== "all") params.set("port", nextPort);
        if (nextAccess !== "all") params.set("access", nextAccess);
        if (nextStatus !== "all") params.set("status", nextStatus);
        if (nextNearby) {
          params.set("lat", String(coords.lat));
          params.set("lng", String(coords.lng));
          params.set("radius", "15000");
        }

        const qs = params.toString();
        const response = await fetch(qs ? `/api/powermap?${qs}` : "/api/powermap", {
          signal: controller.signal,
          cache: "no-store",
        });

        const payload = (await response.json()) as ApiResponse<{
          locations: PowerMapLocation[];
          spatialEngine: SpatialQueryEngine;
        }>;

        if (!response.ok || !payload.ok) {
          setLocationsError(
            payload.ok ? "Unable to load charging locations." : payload.error.message,
          );
          setLocations([]);
          return;
        }

        setLocations(payload.data.locations);
        setSpatialEngine(payload.data.spatialEngine);
      } catch (error) {
        if ((error as { name?: string }).name === "AbortError") {
          return;
        }
        setLocationsError("Unable to reach the PowerMap service. Please try again.");
        setLocations([]);
      } finally {
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void fetchLocationsFromApi(
        query,
        portFilter,
        accessFilter,
        statusFilter,
        nearbyActive,
        nearbyCoords,
      );
    }, 200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    query,
    portFilter,
    accessFilter,
    statusFilter,
    nearbyActive,
    nearbyCoords,
    fetchLocationsFromApi,
  ]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  function updateAll(partial: {
    query?: string;
    port?: ChargingPortFilter;
    access?: ChargingAccessFilter;
    status?: ChargingStatusFilter;
    spotId?: string | null;
    nearby?: boolean;
    coords?: { lat: number; lng: number };
  }) {
    const next = {
      query: partial.query ?? query,
      port: partial.port ?? portFilter,
      access: partial.access ?? accessFilter,
      status: partial.status ?? statusFilter,
      spotId: partial.spotId !== undefined ? partial.spotId : effectiveSelectedId,
      nearby: partial.nearby ?? nearbyActive,
      coords: partial.coords ?? nearbyCoords,
    };
    syncUrl(next);
  }

  function handleToggleNearby() {
    if (nearbyActive) {
      setNearbyActive(false);
      setNearbyLabel(null);
      updateAll({ nearby: false });
      return;
    }

    const fallback = { lat: POWERMAP_CENTER.lat, lng: POWERMAP_CENTER.lng };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setNearbyCoords(coords);
          setNearbyActive(true);
          setNearbyLabel("Near your location (15 km)");
          updateAll({ nearby: true, coords });
        },
        () => {
          setNearbyCoords(fallback);
          setNearbyActive(true);
          setNearbyLabel("Near Pune Center (15 km)");
          updateAll({ nearby: true, coords: fallback });
        },
        { timeout: 4000 },
      );
      return;
    }

    setNearbyCoords(fallback);
    setNearbyActive(true);
    setNearbyLabel("Near Pune Center (15 km)");
    updateAll({ nearby: true, coords: fallback });
  }

  function handleSelectFromMap(id: string) {
    setSelectedId(id);
    updateAll({ spotId: id });
    document.getElementById(`powermap-card-${id}`)?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }

  function handleResetFilters() {
    setQuery("");
    setPortFilter("all");
    setAccessFilter("all");
    setStatusFilter("all");
    setNearbyActive(false);
    setNearbyLabel(null);
    setSelectedId(null);
    router.replace(pathname, { scroll: false });
  }

  return (
    <div className="space-y-8">
      <PowerMapVerifiedPanel />

      <DemoSimulatorDisclosure
        title="Demo Simulator: Sample Pune Phone-Charging Outlets & Plug Guides"
        description="Expand only to preview the 20 simulated Pune mobile phone charging outlets, community status reporting UI, and country plug guides. These records are NOT verified real-world locations."
      >
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
        >
          <p className="text-navy-brand">
            <span className="font-semibold">Demo Mode:</span> Charging locations, availability
            reports, and plug compatibility guides are simulated sample data for demonstration
            purposes.
          </p>
          <Badge variant="amber">Simulated Data</Badge>
        </div>

        <div className="space-y-2">
          <PowerMapFilters
            query={query}
            onQueryChange={(val) => {
              setQuery(val);
              updateAll({ query: val });
            }}
            portFilter={portFilter}
            onPortFilterChange={(val) => {
              setPortFilter(val);
              updateAll({ port: val });
            }}
            accessFilter={accessFilter}
            onAccessFilterChange={(val) => {
              setAccessFilter(val);
              updateAll({ access: val });
            }}
            statusFilter={statusFilter}
            onStatusFilterChange={(val) => {
              setStatusFilter(val);
              updateAll({ status: val });
            }}
            nearbyActive={nearbyActive}
            nearbyLabel={nearbyLabel}
            onToggleNearby={handleToggleNearby}
            totalCount={locations.length}
          />

          {nearbyActive && spatialEngine !== "none" ? (
            <p className="font-mono text-xs text-text-muted">Spatial engine: {spatialEngine}</p>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 lg:hidden">
          <span className="text-xs font-medium text-text-muted">View mode</span>
          <fieldset
            aria-label="Toggle PowerMap list or map view"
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
            <PowerMapCanvas
              locations={locations}
              selectedId={effectiveSelectedId}
              onSelect={handleSelectFromMap}
            />
            <p className="mt-2 text-xs text-text-muted">
              Click a pin to highlight its charging card, or select a card to center the map.
            </p>
          </div>

          <div
            className={[
              "space-y-4 lg:col-span-6 xl:col-span-5",
              mobileView === "list" ? "block" : "hidden lg:block",
            ].join(" ")}
          >
            {isLoading ? (
              <LoadingState label="Loading Pune charging locations" rows={4} />
            ) : locationsError ? (
              <ErrorState
                title="PowerMap database unavailable"
                message={locationsError}
                onRetry={() =>
                  void fetchLocationsFromApi(
                    query,
                    portFilter,
                    accessFilter,
                    statusFilter,
                    nearbyActive,
                    nearbyCoords,
                  )
                }
              />
            ) : locations.length === 0 ? (
              <EmptyState
                title="No matching charging locations"
                description="Try clearing your search or widening the charging port, access, or status filters."
                actionLabel="Reset filters"
                onAction={handleResetFilters}
              />
            ) : (
              <div className="space-y-4 lg:max-h-[640px] lg:overflow-y-auto lg:pr-1">
                {locations.map((spot) => (
                  <PowerMapCard
                    key={spot.id}
                    spot={spot}
                    isSelected={spot.id === effectiveSelectedId}
                    onSelect={(id) => {
                      setSelectedId(id);
                      updateAll({ spotId: id });
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <CountryPlugGuideSection guides={initialGuides} guidesError={initialGuidesError} />
      </DemoSimulatorDisclosure>
    </div>
  );
}
