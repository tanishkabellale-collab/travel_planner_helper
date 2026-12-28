"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DemoSimulatorDisclosure } from "@/components/ui/DemoSimulatorDisclosure";
import { ListIcon, MapIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { CareCompareDrawer } from "@/features/verified-care/components/CareCompareDrawer";
import { CareFilters } from "@/features/verified-care/components/CareFilters";
import { CareMapCanvas } from "@/features/verified-care/components/CareMapCanvas";
import { CareOfficialFacilitiesPanel } from "@/features/verified-care/components/CareOfficialFacilitiesPanel";
import { CareProviderCard } from "@/features/verified-care/components/CareProviderCard";
import { CareSafetyBanner } from "@/features/verified-care/components/CareSafetyBanner";
import {
  CARE_LOCATION_PRESETS,
  getAreaPreset,
  VALID_DAY_OFFSETS,
  VALID_RADIUS_OPTIONS,
  VALID_TIME_SLOTS,
  VALID_VERIFICATION_FILTERS,
} from "@/features/verified-care/lib/care-validation";
import type {
  CareDayOffsetFilter,
  CareRadiusOption,
  CareSearchResponse,
  CareSpatialEngine,
  CareSpecialty,
  CareTimeSlotFilter,
  CareVerificationStatus,
  RankedCareProvider,
} from "@/features/verified-care/types";
import type { ApiResponse } from "@/types";

interface CareExplorerProps {
  initialData: CareSearchResponse;
  initialError: string | null;
}

export function CareExplorer({ initialData, initialError }: CareExplorerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialPreset = getAreaPreset(searchParams.get("area"));

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [specialtySlug, setSpecialtySlug] = useState(
    searchParams.get("specialty")?.toLowerCase() ?? "all",
  );
  const [areaId, setAreaId] = useState(initialPreset.id);
  const [originCoords, setOriginCoords] = useState<{ lat: number; lng: number }>(() => {
    const lat = Number(searchParams.get("lat"));
    const lng = Number(searchParams.get("lng"));
    if (
      searchParams.has("lat") &&
      searchParams.has("lng") &&
      Number.isFinite(lat) &&
      Number.isFinite(lng)
    ) {
      return { lat, lng };
    }
    return { lat: initialPreset.lat, lng: initialPreset.lng };
  });
  const [usingCustomGeo, setUsingCustomGeo] = useState(
    searchParams.has("lat") && searchParams.has("lng"),
  );

  const rawRadius = searchParams.get("radius");
  const [radius, setRadius] = useState<CareRadiusOption>(
    rawRadius && VALID_RADIUS_OPTIONS.has(rawRadius as CareRadiusOption)
      ? (rawRadius as CareRadiusOption)
      : "10",
  );

  const [budgetInput, setBudgetInput] = useState(searchParams.get("maxBudget") ?? "");
  const [includeUnknownFees, setIncludeUnknownFees] = useState(
    searchParams.get("includeUnknownFees") === "1",
  );

  const rawDay = searchParams.get("day");
  const [dayOffset, setDayOffset] = useState<CareDayOffsetFilter>(
    rawDay && VALID_DAY_OFFSETS.has(rawDay as CareDayOffsetFilter)
      ? (rawDay as CareDayOffsetFilter)
      : "any",
  );

  const rawTime = searchParams.get("time");
  const [timeSlot, setTimeSlot] = useState<CareTimeSlotFilter>(
    rawTime && VALID_TIME_SLOTS.has(rawTime as CareTimeSlotFilter)
      ? (rawTime as CareTimeSlotFilter)
      : "any",
  );

  const rawVerification = searchParams.get("verification");
  const [verificationFilter, setVerificationFilter] = useState<"all" | CareVerificationStatus>(
    rawVerification &&
      VALID_VERIFICATION_FILTERS.has(rawVerification as "all" | CareVerificationStatus)
      ? (rawVerification as "all" | CareVerificationStatus)
      : "all",
  );

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");

  const [results, setResults] = useState<readonly RankedCareProvider[]>(initialData.results);
  const [specialties] = useState<readonly CareSpecialty[]>(initialData.specialties);
  const [excludedOverBudgetCount, setExcludedOverBudgetCount] = useState(
    initialData.excludedOverBudgetCount,
  );
  const [excludedUnknownFeeCount, setExcludedUnknownFeeCount] = useState(
    initialData.excludedUnknownFeeCount,
  );
  const [spatialEngine, setSpatialEngine] = useState<CareSpatialEngine>(initialData.spatialEngine);
  const [error, setError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  const isFirstMount = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const syncUrl = useCallback(
    (state: {
      query: string;
      specialtySlug: string;
      areaId: string;
      usingCustomGeo: boolean;
      coords: { lat: number; lng: number };
      radius: CareRadiusOption;
      budgetInput: string;
      includeUnknownFees: boolean;
      dayOffset: CareDayOffsetFilter;
      timeSlot: CareTimeSlotFilter;
      verificationFilter: "all" | CareVerificationStatus;
    }) => {
      const params = new URLSearchParams();
      if (state.query.trim()) params.set("q", state.query.trim());
      if (state.specialtySlug !== "all") params.set("specialty", state.specialtySlug);
      if (state.areaId !== "pune-center") params.set("area", state.areaId);
      if (state.usingCustomGeo) {
        params.set("lat", state.coords.lat.toFixed(4));
        params.set("lng", state.coords.lng.toFixed(4));
      }
      if (state.radius !== "10") params.set("radius", state.radius);
      if (state.budgetInput.trim()) params.set("maxBudget", state.budgetInput.trim());
      if (state.includeUnknownFees && state.budgetInput.trim()) {
        params.set("includeUnknownFees", "1");
      }
      if (state.dayOffset !== "any") params.set("day", state.dayOffset);
      if (state.timeSlot !== "any") params.set("time", state.timeSlot);
      if (state.verificationFilter !== "all") params.set("verification", state.verificationFilter);

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const fetchProviders = useCallback(
    async (state: {
      query: string;
      specialtySlug: string;
      areaId: string;
      usingCustomGeo: boolean;
      coords: { lat: number; lng: number };
      radius: CareRadiusOption;
      budgetInput: string;
      includeUnknownFees: boolean;
      dayOffset: CareDayOffsetFilter;
      timeSlot: CareTimeSlotFilter;
      verificationFilter: "all" | CareVerificationStatus;
    }) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (state.query.trim()) params.set("q", state.query.trim());
        if (state.specialtySlug !== "all") params.set("specialty", state.specialtySlug);
        params.set("area", state.areaId);
        if (state.usingCustomGeo) {
          params.set("lat", String(state.coords.lat));
          params.set("lng", String(state.coords.lng));
        }
        params.set("radius", state.radius);
        if (state.budgetInput.trim()) params.set("maxBudget", state.budgetInput.trim());
        if (state.includeUnknownFees && state.budgetInput.trim()) {
          params.set("includeUnknownFees", "1");
        }
        if (state.dayOffset !== "any") params.set("day", state.dayOffset);
        if (state.timeSlot !== "any") params.set("time", state.timeSlot);
        if (state.verificationFilter !== "all")
          params.set("verification", state.verificationFilter);

        const response = await fetch(`/api/verified-care?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const payload = (await response.json()) as ApiResponse<CareSearchResponse>;
        if (!response.ok || !payload.ok) {
          const message = !payload.ok
            ? payload.error.message
            : "Unable to load Verified Care providers.";
          throw new Error(message);
        }

        setResults(payload.data.results);
        setExcludedOverBudgetCount(payload.data.excludedOverBudgetCount);
        setExcludedUnknownFeeCount(payload.data.excludedUnknownFeeCount);
        setSpatialEngine(payload.data.spatialEngine);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        setError(err instanceof Error ? err.message : "Unable to load Verified Care providers.");
      } finally {
        if (!controller.signal.aborted) {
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

    const stateSnapshot = {
      query,
      specialtySlug,
      areaId,
      usingCustomGeo,
      coords: originCoords,
      radius,
      budgetInput,
      includeUnknownFees,
      dayOffset,
      timeSlot,
      verificationFilter,
    };

    const timer = setTimeout(() => {
      syncUrl(stateSnapshot);
      void fetchProviders(stateSnapshot);
    }, 220);

    return () => clearTimeout(timer);
  }, [
    query,
    specialtySlug,
    areaId,
    usingCustomGeo,
    originCoords,
    radius,
    budgetInput,
    includeUnknownFees,
    dayOffset,
    timeSlot,
    verificationFilter,
    syncUrl,
    fetchProviders,
  ]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  function handleAreaChange(nextAreaId: string) {
    const preset = getAreaPreset(nextAreaId);
    setAreaId(preset.id);
    setUsingCustomGeo(false);
    setOriginCoords({ lat: preset.lat, lng: preset.lng });
  }

  function handleRequestBrowserLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUsingCustomGeo(true);
        setOriginCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        });
      },
      () => {
        setUsingCustomGeo(false);
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  }

  function handleResetFilters() {
    const defaultPreset = CARE_LOCATION_PRESETS[0] ?? getAreaPreset("pune-center");
    setQuery("");
    setSpecialtySlug("all");
    setAreaId(defaultPreset.id);
    setUsingCustomGeo(false);
    setOriginCoords({ lat: defaultPreset.lat, lng: defaultPreset.lng });
    setRadius("10");
    setBudgetInput("");
    setIncludeUnknownFees(false);
    setDayOffset("any");
    setTimeSlot("any");
    setVerificationFilter("all");
    setSelectedId(null);
  }

  function handleToggleCompare(id: number) {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, id];
    });
  }

  const comparedProviders = useMemo(
    () =>
      compareIds
        .map((id) => results.find((item) => item.id === id))
        .filter((item): item is RankedCareProvider => item !== undefined),
    [compareIds, results],
  );

  return (
    <div className="space-y-6">
      <CareOfficialFacilitiesPanel />

      <DemoSimulatorDisclosure
        title="Demo Simulator: Synthetic Doctors, Fees, Slots & Reviews"
        description="Verified doctors, consultation fees, live appointment slots, and patient reviews are unavailable from open government directories. Expand only to preview the simulated ranking and fee-breakdown prototype."
      >
        <CareSafetyBanner
          demoAnchorDate={initialData.demoAnchorDate}
          timezone={initialData.timezone}
        />

        <CareFilters
          query={query}
          onQueryChange={setQuery}
          specialties={specialties}
          specialtySlug={specialtySlug}
          onSpecialtyChange={setSpecialtySlug}
          areaId={areaId}
          onAreaChange={handleAreaChange}
          usingCustomGeo={usingCustomGeo}
          onRequestBrowserLocation={handleRequestBrowserLocation}
          radius={radius}
          onRadiusChange={setRadius}
          budgetInput={budgetInput}
          onBudgetInputChange={setBudgetInput}
          includeUnknownFees={includeUnknownFees}
          onIncludeUnknownFeesChange={setIncludeUnknownFees}
          dayOffset={dayOffset}
          onDayOffsetChange={setDayOffset}
          timeSlot={timeSlot}
          onTimeSlotChange={setTimeSlot}
          verificationFilter={verificationFilter}
          onVerificationFilterChange={setVerificationFilter}
          totalCount={results.length}
          onResetFilters={handleResetFilters}
        />

        {budgetInput.trim() !== "" &&
        (excludedOverBudgetCount > 0 || excludedUnknownFeeCount > 0) ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-elevated px-4 py-2.5 text-xs text-text-muted">
            <span>
              Budget filter active (max INR {budgetInput}): excluded{" "}
              <strong className="text-text-primary">{excludedOverBudgetCount}</strong> over-budget
              and <strong className="text-text-primary">{excludedUnknownFeeCount}</strong>{" "}
              incomplete/unknown fee profiles.
            </span>
            <Badge variant="navy">Spatial: {spatialEngine}</Badge>
          </div>
        ) : null}

        <CareCompareDrawer
          providers={comparedProviders}
          onRemove={(id) => setCompareIds((prev) => prev.filter((item) => item !== id))}
          onClear={() => setCompareIds([])}
        />

        <div className="flex items-center justify-between gap-3 lg:hidden">
          <span className="font-mono text-xs text-text-muted">
            {results.length} matching {results.length === 1 ? "profile" : "profiles"}
          </span>

          <div className="inline-flex rounded-xl border border-border-subtle bg-surface-elevated p-1">
            <button
              type="button"
              onClick={() => setMobileView("list")}
              aria-pressed={mobileView === "list"}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mobileView === "list"
                  ? "bg-accent text-white"
                  : "text-text-muted hover:text-text-primary",
              ].join(" ")}
            >
              <ListIcon className="h-3.5 w-3.5" />
              <span>List</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileView("map")}
              aria-pressed={mobileView === "map"}
              className={[
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mobileView === "map"
                  ? "bg-accent text-white"
                  : "text-text-muted hover:text-text-primary",
              ].join(" ")}
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>Map</span>
            </button>
          </div>
        </div>

        {error ? (
          <ErrorState
            title="Verified Care directory unavailable"
            message={error}
            onRetry={() =>
              void fetchProviders({
                query,
                specialtySlug,
                areaId,
                usingCustomGeo,
                coords: originCoords,
                radius,
                budgetInput,
                includeUnknownFees,
                dayOffset,
                timeSlot,
                verificationFilter,
              })
            }
          />
        ) : null}

        {!error ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div
              className={[
                "lg:col-span-5",
                mobileView === "list" ? "hidden lg:block" : "block",
              ].join(" ")}
            >
              <div className="lg:sticky lg:top-20">
                <CareMapCanvas
                  providers={results}
                  originLat={originCoords.lat}
                  originLng={originCoords.lng}
                  selectedId={selectedId}
                  onSelect={(id) => {
                    setSelectedId(id);
                    setMobileView("list");
                  }}
                />
              </div>
            </div>

            <div
              className={["lg:col-span-7", mobileView === "map" ? "hidden lg:block" : "block"].join(
                " ",
              )}
            >
              {isLoading ? (
                <LoadingState label="Recalculating Verified Care ranking" rows={5} />
              ) : results.length === 0 ? (
                <EmptyState
                  title="No simulated doctors match your current filters"
                  description="Try expanding your distance radius, increasing your INR budget cap, clearing the slot time filter, or resetting specialty filters."
                  actionLabel="Reset Filters & Show Results"
                  onAction={handleResetFilters}
                />
              ) : (
                <div className="space-y-4">
                  {results.map((provider) => (
                    <CareProviderCard
                      key={provider.id}
                      provider={provider}
                      isSelected={provider.id === selectedId}
                      isCompared={compareIds.includes(provider.id)}
                      canAddCompare={compareIds.length < 3}
                      onSelect={(id) => setSelectedId(id)}
                      onToggleCompare={handleToggleCompare}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </DemoSimulatorDisclosure>
    </div>
  );
}
