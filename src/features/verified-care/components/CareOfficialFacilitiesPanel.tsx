"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ExternalLinkIcon } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import {
  CARE_OFFICIAL_STATES,
  type CareOfficialFacility,
  type CareOfficialStateFilter,
} from "@/features/verified-care/lib/care-official-constants";
import type { ApiResponse } from "@/types";

const FACILITY_TYPE_LABEL: Record<string, string> = {
  aiims: "AIIMS",
  medical_college_hospital: "Govt. Medical College & Hospital",
  specialty_hospital: "Specialty Govt. Hospital",
  district_hospital: "District / Regional Hospital",
};

export function CareOfficialFacilitiesPanel() {
  const [selectedState, setSelectedState] = useState<CareOfficialStateFilter>("all");
  const [facilities, setFacilities] = useState<CareOfficialFacility[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFacilities = useCallback(
    async (state: CareOfficialStateFilter, signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/verified-care/official?state=${state}`, {
          signal,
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
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadFacilities(selectedState, controller.signal);
    return () => controller.abort();
  }, [selectedState, loadFacilities]);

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
                onClick={() => setSelectedState(st.id)}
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
      </div>

      {error ? (
        <ErrorState
          title="Official hospitals unavailable"
          message={error}
          onRetry={() => void loadFacilities(selectedState)}
        />
      ) : isLoading ? (
        <LoadingState label="Loading official government hospitals" rows={3} />
      ) : facilities.length === 0 ? (
        <EmptyState
          title="No official facilities loaded yet"
          description="Apply Migration 010 and seed_verified_care_official.sql in Supabase SQL Editor to populate the 60 official government hospitals across all six states."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((facility) => (
            <article
              key={facility.id}
              className="flex flex-col justify-between rounded-xl border border-border-subtle bg-surface p-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="success">Official Source</Badge>
                  <Badge variant="muted">
                    {FACILITY_TYPE_LABEL[facility.facilityType ?? ""] ?? "Public Hospital"}
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-text-primary">{facility.name}</h3>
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
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-xs">
                {facility.officialWebsite ? (
                  <a
                    href={facility.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    <span>Official portal</span>
                    <ExternalLinkIcon className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-text-muted">No portal listed</span>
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
          ))}
        </div>
      )}
    </section>
  );
}
