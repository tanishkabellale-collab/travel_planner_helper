"use client";

import { CloseIcon, LocalPicksIcon, SearchIcon } from "@/components/ui/Icons";
import { CARE_LOCATION_PRESETS } from "@/features/verified-care/lib/care-validation";
import type {
  CareDayOffsetFilter,
  CareRadiusOption,
  CareSpecialty,
  CareTimeSlotFilter,
  CareVerificationStatus,
} from "@/features/verified-care/types";

const RADIUS_OPTIONS: readonly { id: CareRadiusOption; label: string }[] = [
  { id: "2", label: "2 km" },
  { id: "5", label: "5 km" },
  { id: "10", label: "10 km" },
  { id: "25", label: "25 km" },
  { id: "all", label: "All Pune" },
];

const BUDGET_PRESETS: readonly { label: string; value: string }[] = [
  { label: "Any budget", value: "" },
  { label: "<= INR 700", value: "700" },
  { label: "<= INR 1,000", value: "1000" },
  { label: "<= INR 1,300", value: "1300" },
];

const DAY_OPTIONS: readonly { id: CareDayOffsetFilter; label: string }[] = [
  { id: "any", label: "Any day" },
  { id: "0", label: "Today (Day 0)" },
  { id: "1", label: "Tomorrow (+1d)" },
  { id: "2", label: "Day +2" },
];

const TIME_OPTIONS: readonly { id: CareTimeSlotFilter; label: string }[] = [
  { id: "any", label: "Any time" },
  { id: "09:00", label: "09:00" },
  { id: "10:30", label: "10:30" },
  { id: "12:00", label: "12:00" },
  { id: "16:00", label: "16:00" },
  { id: "18:00", label: "18:00" },
];

const VERIFICATION_OPTIONS: readonly { id: "all" | CareVerificationStatus; label: string }[] = [
  { id: "all", label: "All evidence states" },
  { id: "simulated_verified", label: "Simulated verified" },
  { id: "pending", label: "Pending review" },
  { id: "expired", label: "Expired / Recheck" },
  { id: "unverified", label: "Unverified" },
];

interface CareFiltersProps {
  query: string;
  onQueryChange: (value: string) => void;
  specialties: readonly CareSpecialty[];
  specialtySlug: string;
  onSpecialtyChange: (slug: string) => void;
  areaId: string;
  onAreaChange: (areaId: string) => void;
  usingCustomGeo: boolean;
  onRequestBrowserLocation: () => void;
  radius: CareRadiusOption;
  onRadiusChange: (radius: CareRadiusOption) => void;
  budgetInput: string;
  onBudgetInputChange: (value: string) => void;
  includeUnknownFees: boolean;
  onIncludeUnknownFeesChange: (value: boolean) => void;
  dayOffset: CareDayOffsetFilter;
  onDayOffsetChange: (day: CareDayOffsetFilter) => void;
  timeSlot: CareTimeSlotFilter;
  onTimeSlotChange: (time: CareTimeSlotFilter) => void;
  verificationFilter: "all" | CareVerificationStatus;
  onVerificationFilterChange: (status: "all" | CareVerificationStatus) => void;
  totalCount: number;
  onResetFilters: () => void;
}

export function CareFilters({
  query,
  onQueryChange,
  specialties,
  specialtySlug,
  onSpecialtyChange,
  areaId,
  onAreaChange,
  usingCustomGeo,
  onRequestBrowserLocation,
  radius,
  onRadiusChange,
  budgetInput,
  onBudgetInputChange,
  includeUnknownFees,
  onIncludeUnknownFeesChange,
  dayOffset,
  onDayOffsetChange,
  timeSlot,
  onTimeSlotChange,
  verificationFilter,
  onVerificationFilterChange,
  totalCount,
  onResetFilters,
}: CareFiltersProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-5">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="relative min-w-0 lg:col-span-5">
          <label htmlFor="care-search-input" className="sr-only">
            Search doctor name, specialty, clinic, or Pune area
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            id="care-search-input"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search doctor, specialty, clinic, or area..."
            className="w-full rounded-xl border border-border-subtle bg-surface py-2.5 pr-10 pl-10 text-sm text-text-primary placeholder:text-text-muted/80"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear search query"
              className="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-text-muted hover:bg-surface-muted hover:text-text-primary"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="min-w-0 lg:col-span-3">
          <label htmlFor="care-specialty-select" className="sr-only">
            Filter by medical specialty
          </label>
          <select
            id="care-specialty-select"
            value={specialtySlug}
            onChange={(e) => onSpecialtyChange(e.target.value)}
            className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-sm text-text-primary"
          >
            <option value="all">All 12 specialties</option>
            {specialties.map((spec) => (
              <option key={spec.id} value={spec.slug}>
                {spec.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:col-span-4">
          <label htmlFor="care-area-select" className="sr-only">
            Select reference area in Pune
          </label>
          <select
            id="care-area-select"
            value={areaId}
            onChange={(e) => onAreaChange(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-border-subtle bg-surface px-3 py-2.5 text-sm text-text-primary"
          >
            {CARE_LOCATION_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                Near {preset.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRequestBrowserLocation}
            title="Optional: use current approximate browser coordinates without saving them"
            className={[
              "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors",
              usingCustomGeo
                ? "border-navy-brand bg-navy-brand text-white"
                : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
            ].join(" ")}
          >
            <LocalPicksIcon className="h-3.5 w-3.5" />
            <span>{usingCustomGeo ? "GPS Active" : "Use GPS"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-border-subtle pt-4 md:grid-cols-2 lg:grid-cols-12">
        <div className="space-y-1.5 lg:col-span-4">
          <span className="block font-mono text-[11px] font-medium uppercase text-text-muted">
            Radius
          </span>
          <fieldset
            aria-label="Geographic search radius"
            className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
          >
            {RADIUS_OPTIONS.map((opt) => {
              const active = radius === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onRadiusChange(opt.id)}
                  className={[
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                  ].join(" ")}
                >
                  {opt.label}
                </button>
              );
            })}
          </fieldset>
        </div>

        <div className="space-y-1.5 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="care-budget-input"
              className="font-mono text-[11px] font-medium uppercase text-text-muted"
            >
              Max Estimated Total (INR)
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              id="care-budget-input"
              type="number"
              min={0}
              max={100000}
              step={50}
              value={budgetInput}
              onChange={(e) => onBudgetInputChange(e.target.value)}
              placeholder="No cap (e.g. 900)"
              className="w-36 rounded-lg border border-border-subtle bg-surface px-2.5 py-1 font-mono text-xs text-text-primary"
            />
            {BUDGET_PRESETS.map((preset) => {
              const active = budgetInput === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onBudgetInputChange(preset.value)}
                  className={[
                    "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    active
                      ? "border-navy-brand bg-navy-brand text-white"
                      : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                  ].join(" ")}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          {budgetInput.trim() !== "" ? (
            <label className="mt-1 flex items-center gap-2 text-xs text-text-muted">
              <input
                type="checkbox"
                checked={includeUnknownFees}
                onChange={(e) => onIncludeUnknownFeesChange(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border-subtle accent-accent"
              />
              <span>Show flagged incomplete/unknown fee totals separately</span>
            </label>
          ) : null}
        </div>

        <div className="space-y-1.5 lg:col-span-4">
          <span className="block font-mono text-[11px] font-medium uppercase text-text-muted">
            Simulated Availability &amp; Evidence
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select
              aria-label="Filter by demo day"
              value={dayOffset}
              onChange={(e) => onDayOffsetChange(e.target.value as CareDayOffsetFilter)}
              className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-text-primary"
            >
              {DAY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by simulated slot time"
              value={timeSlot}
              onChange={(e) => onTimeSlotChange(e.target.value as CareTimeSlotFilter)}
              className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-text-primary"
            >
              {TIME_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by verification evidence status"
              value={verificationFilter}
              onChange={(e) =>
                onVerificationFilterChange(e.target.value as "all" | CareVerificationStatus)
              }
              className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-text-primary"
            >
              {VERIFICATION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-xs text-text-muted">
        <p className="font-mono">
          Showing <strong className="text-navy-brand">{totalCount}</strong> matching simulated{" "}
          {totalCount === 1 ? "profile" : "profiles"} (hard filters applied before ranking)
        </p>

        <button
          type="button"
          onClick={onResetFilters}
          className="font-medium text-accent hover:underline"
        >
          Reset all filters
        </button>
      </div>
    </div>
  );
}
