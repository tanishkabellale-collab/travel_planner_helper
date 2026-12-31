"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import {
  CARE_OFFICIAL_FACILITY_TYPES,
  CARE_OFFICIAL_STALE_DAYS,
  CARE_OFFICIAL_STATES,
  type CareOfficialFacility,
  type CareOfficialFacilityTypeFilter,
  type CareOfficialStateFilter,
  formatOfficialVerifiedDate,
} from "@/features/verified-care/lib/care-official-constants";
import type { ApiResponse } from "@/types";

const VALID_STATE_IDS = new Set<CareOfficialStateFilter>(CARE_OFFICIAL_STATES.map((s) => s.id));
const VALID_TYPE_IDS = new Set<CareOfficialFacilityTypeFilter>(
  CARE_OFFICIAL_FACILITY_TYPES.map((t) => t.id),
);

function parseUrlState(raw: string | null): CareOfficialStateFilter {
  const normalized = (raw ?? "all").trim().toLowerCase() as CareOfficialStateFilter;
  return VALID_STATE_IDS.has(normalized) ? normalized : "all";
}

function parseUrlFacilityType(raw: string | null): CareOfficialFacilityTypeFilter {
  const normalized = (raw ?? "all").trim().toLowerCase() as CareOfficialFacilityTypeFilter;
  return VALID_TYPE_IDS.has(normalized) ? normalized : "all";
}

const FACILITY_TYPE_LABEL: Record<string, string> = {
  aiims: "AIIMS",
  medical_college_hospital: "Govt. Medical College & Hospital",
  specialty_hospital: "Specialty Govt. Hospital",
  district_hospital: "District / Regional Hospital",
};

export function CareOfficialFacilitiesPanel() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedState = parseUrlState(searchParams.get("state"));
  const facilityType = parseUrlFacilityType(searchParams.get("facilityType"));
  const appliedQuery = (searchParams.get("officialQ") ?? "").trim();
  const includeUnverified = searchParams.get("includeUnverified") === "1";

  const [searchInput, setSearchInput] = useState(appliedQuery);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [facilities, setFacilities] = useState<CareOfficialFacility[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setSearchInput(appliedQuery);
  }, [appliedQuery]);

  const updateOfficialParams = useCallback(
    (patch: {
      state?: CareOfficialStateFilter;
      facilityType?: CareOfficialFacilityTypeFilter;
      officialQ?: string;
      includeUnverified?: boolean;
    }) => {
      const params = new URLSearchParams(searchParams.toString());
      if (patch.state !== undefined) {
        if (patch.state === "all") params.delete("state");
        else params.set("state", patch.state);
      }
      if (patch.facilityType !== undefined) {
        if (patch.facilityType === "all") params.delete("facilityType");
        else params.set("facilityType", patch.facilityType);
      }
      if (patch.officialQ !== undefined) {
        const trimmed = patch.officialQ.trim();
        if (!trimmed) params.delete("officialQ");
        else params.set("officialQ", trimmed);
      }
      if (patch.includeUnverified !== undefined) {
        if (!patch.includeUnverified) params.delete("includeUnverified");
        else params.set("includeUnverified", "1");
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchInput(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        updateOfficialParams({ officialQ: value });
      }, 250);
    },
    [updateOfficialParams],
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const loadFacilities = useCallback(
    async (params: {
      state: CareOfficialStateFilter;
      facilityType: CareOfficialFacilityTypeFilter;
      query: string;
      includeUnverified: boolean;
      location: { lat: number; lng: number } | null;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        qs.set("state", params.state);
        if (params.facilityType !== "all") qs.set("facilityType", params.facilityType);
        if (params.query) qs.set("q", params.query);
        if (params.includeUnverified) qs.set("includeUnverified", "1");
        if (params.location) {
          qs.set("lat", String(params.location.lat));
          qs.set("lng", String(params.location.lng));
        }

        const res = await fetch(`/api/verified-care/official?${qs.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const body = (await res.json()) as ApiResponse<{
          facilities: CareOfficialFacility[];
        }>;
        if (!res.ok || !body.ok) {
          throw new Error(body.ok ? "Unable to load official hospitals." : body.error.message);
        }
        setFacilities(body.data.facilities);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Unable to load official hospitals.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    void loadFacilities({
      state: selectedState,
      facilityType,
      query: appliedQuery,
      includeUnverified,
      location: userLocation,
    });
  }, [selectedState, facilityType, appliedQuery, includeUnverified, userLocation, loadFacilities]);

  function handleUseMyLocation() {
    setLocationError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError("Location services are unavailable in this browser.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setUserLocation({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      (geoErr) => {
        setIsLocating(false);
        setLocationError(
          geoErr.code === geoErr.PERMISSION_DENIED
            ? "Location permission denied. Showing hospitals in default directory order."
            : "Unable to determine your location right now. Please try again.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function handleResetFilters() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSearchInput("");
    setUserLocation(null);
    setLocationError(null);
    updateOfficialParams({
      state: "all",
      facilityType: "all",
      officialQ: "",
      includeUnverified: false,
    });
  }

  const hasActiveFilters =
    selectedState !== "all" ||
    facilityType !== "all" ||
    appliedQuery.length > 0 ||
    includeUnverified ||
    userLocation !== null;

  return (
    <section
      aria-label="Official government healthcare facilities"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Official Government Hospitals · 6 States</Badge>
            <Badge variant="navy">{facilities.length} facilities</Badge>
            {userLocation ? <Badge variant="accent">Sorted by distance</Badge> : null}
          </div>
          <h2 className="text-lg font-bold text-text-primary">
            Verified Public Healthcare Directory
          </h2>
          <p className="text-xs leading-relaxed text-text-muted">
            Official AIIMS, Government Medical Colleges, and District Hospitals across Maharashtra,
            Assam, Uttar Pradesh, Rajasthan, Himachal Pradesh, and Kerala. Consultation fees, doctor
            rosters, phone numbers, and live emergency bed status are not fabricated — unavailable
            fields are shown as unverified.
          </p>
        </div>

        <fieldset className="m-0 flex flex-wrap gap-1.5 border-0 p-0">
          <legend className="sr-only">Filter official hospitals by state</legend>
          {CARE_OFFICIAL_STATES.map((st) => {
            const active = selectedState === st.id;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={active}
                onClick={() => updateOfficialParams({ state: st.id })}
                className={[
                  "min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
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
      </div>

      {/* Deterministic search, facility type, and user-location distance controls */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border-subtle bg-surface p-3 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-5">
          <label
            htmlFor="official-care-search"
            className="block font-mono text-[11px] font-medium text-text-muted"
          >
            Search hospital, city, or district
          </label>
          <input
            id="official-care-search"
            type="search"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="e.g. AIIMS, Nagpur, Shimla..."
            className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-primary placeholder:text-text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor="official-care-type"
            className="block font-mono text-[11px] font-medium text-text-muted"
          >
            Facility type
          </label>
          <select
            id="official-care-type"
            value={facilityType}
            onChange={(e) =>
              updateOfficialParams({
                facilityType: e.target.value as CareOfficialFacilityTypeFilter,
              })
            }
            className="mt-1 w-full rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {CARE_OFFICIAL_FACILITY_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 sm:col-span-3 sm:justify-end">
          {userLocation ? (
            <button
              type="button"
              onClick={() => setUserLocation(null)}
              className="min-h-[34px] rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-text-primary transition hover:border-danger hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Clear location
            </button>
          ) : (
            <button
              type="button"
              disabled={isLocating}
              onClick={handleUseMyLocation}
              className="min-h-[34px] rounded-lg border border-navy-brand bg-navy-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {isLocating ? "Locating..." : "Sort by my location"}
            </button>
          )}
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[34px] rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-text-muted transition hover:border-accent hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Reset
            </button>
          ) : null}
        </div>
        <label className="flex items-center gap-2 text-xs text-text-muted sm:col-span-12">
          <input
            type="checkbox"
            checked={includeUnverified}
            onChange={(e) => updateOfficialParams({ includeUnverified: e.target.checked })}
            className="h-3.5 w-3.5 rounded border-border-subtle text-navy-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
          <span>
            Also show unverified government listings (flagged clearly — source URLs not yet
            re-confirmed)
          </span>
        </label>
      </div>

      {locationError ? (
        <p
          role="alert"
          className="rounded-xl border border-amber/40 bg-amber-soft/70 px-3 py-2 text-xs text-text-primary"
        >
          {locationError}
        </p>
      ) : null}

      {error ? (
        <ErrorState
          title="Official hospitals unavailable"
          message={error}
          onRetry={() =>
            void loadFacilities({
              state: selectedState,
              facilityType,
              query: appliedQuery,
              includeUnverified,
              location: userLocation,
            })
          }
        />
      ) : isLoading ? (
        <LoadingState label="Loading official government hospitals" rows={3} />
      ) : facilities.length === 0 ? (
        <EmptyState
          title={
            hasActiveFilters
              ? "No official facilities match your filters"
              : "No official facilities loaded yet"
          }
          description={
            hasActiveFilters
              ? "Try clearing your search term, facility type, or state filter to view available verified hospitals."
              : "Apply Migration 010 and seed_verified_care_official.sql in Supabase SQL Editor to populate the 60 official government hospitals across all six states."
          }
          actionLabel={hasActiveFilters ? "Reset filters" : undefined}
          onAction={hasActiveFilters ? handleResetFilters : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((facility) => {
            const verifiedDate = formatOfficialVerifiedDate(facility.verifiedAt);
            const sourceLink = facility.sourceUrl ?? facility.officialWebsite;
            return (
              <article
                key={facility.id}
                className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {facility.dataStatus === "verified" ? (
                      <Badge variant="success">Official Source</Badge>
                    ) : (
                      <Badge variant="amber">Unverified Source</Badge>
                    )}
                    <Badge variant="muted">
                      {FACILITY_TYPE_LABEL[facility.facilityType ?? ""] ?? "Public Hospital"}
                    </Badge>
                    {facility.isVerificationStale ? (
                      <Badge variant="amber">
                        Verification outdated (&gt;{CARE_OFFICIAL_STALE_DAYS} days)
                      </Badge>
                    ) : null}
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 text-sm font-bold text-text-primary">{facility.name}</h3>
                    {typeof facility.distanceKm === "number" ? (
                      <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-navy-brand">
                        {facility.distanceKm.toFixed(1)} km
                      </span>
                    ) : null}
                  </div>

                  <p className="font-mono text-[11px] text-text-muted">
                    {facility.city}
                    {facility.district ? ` · ${facility.district}` : ""} ·{" "}
                    {facility.state.replace("-", " ")}
                  </p>
                  {facility.address ? (
                    <p className="text-xs leading-relaxed text-text-muted">{facility.address}</p>
                  ) : null}
                  <p className="text-[11px] text-text-subtle">
                    Phone: {facility.contactPhone ?? "Information unavailable"} · Emergency:{" "}
                    {facility.emergencyAvailable === null
                      ? "Information unavailable"
                      : facility.emergencyAvailable
                        ? "Available"
                        : "Not available"}
                  </p>
                  <p className="text-[11px] text-text-subtle">
                    Doctors, fees, appointment slots &amp; reviews: Information unavailable
                  </p>
                  <div className="space-y-0.5 rounded-lg border border-border-subtle bg-surface-elevated p-2 text-[11px] text-text-muted">
                    <p className="truncate">
                      <span className="font-medium text-text-primary">Source:</span>{" "}
                      {facility.sourceName ?? "Information unavailable"}
                    </p>
                    <p className="font-mono">
                      <span className="font-sans font-medium text-text-primary">Verified:</span>{" "}
                      {verifiedDate ?? "Date unavailable"}
                      {facility.isVerificationStale ? " (stale — recheck source)" : ""}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-xs">
                  {sourceLink ? (
                    <a
                      href={sourceLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                    >
                      <span>Official source</span>
                      <ExternalLinkIcon className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-text-muted">No source link listed</span>
                  )}
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${facility.latitude}&mlon=${facility.longitude}#map=15/${facility.latitude}/${facility.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[11px] text-text-muted hover:text-text-primary hover:underline"
                  >
                    Map pin →
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
