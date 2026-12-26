"use client";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LOCALPICKS_DEMO_CLOCK_ISO } from "@/features/localpicks/lib/localpicks-constants";
import type {
  LocalPickCategory,
  LocalPickCrowdLevel,
  LocalPickTag,
} from "@/features/localpicks/types";

interface LocalPicksFiltersProps {
  query: string;
  area: string;
  categorySlug: string;
  selectedTagIds: number[];
  maxBudget: string;
  maxDuration: string;
  crowdPreference: LocalPickCrowdLevel;
  verifiedOnly: boolean;
  radius: string;
  useDemoClock: boolean;
  categories: readonly LocalPickCategory[];
  tags: readonly LocalPickTag[];
  areas: readonly string[];
  isAuthenticated: boolean;
  geoMessage: string | null;
  prefsStatusMessage: string | null;
  isPrefsBusy: boolean;
  onQueryChange: (value: string) => void;
  onAreaChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onToggleTag: (tagId: number) => void;
  onMaxBudgetChange: (value: string) => void;
  onMaxDurationChange: (value: string) => void;
  onCrowdChange: (value: LocalPickCrowdLevel) => void;
  onVerifiedOnlyChange: (checked: boolean) => void;
  onRadiusChange: (value: string) => void;
  onToggleDemoClock: (checked: boolean) => void;
  onUseMyLocation: () => void;
  onLoadPreferences: () => void;
  onSavePreferences: () => void;
  onReset: () => void;
}

export function LocalPicksFilters({
  query,
  area,
  categorySlug,
  selectedTagIds,
  maxBudget,
  maxDuration,
  crowdPreference,
  verifiedOnly,
  radius,
  useDemoClock,
  categories,
  tags,
  areas,
  isAuthenticated,
  geoMessage,
  prefsStatusMessage,
  isPrefsBusy,
  onQueryChange,
  onAreaChange,
  onCategoryChange,
  onToggleTag,
  onMaxBudgetChange,
  onMaxDurationChange,
  onCrowdChange,
  onVerifiedOnlyChange,
  onRadiusChange,
  onToggleDemoClock,
  onUseMyLocation,
  onLoadPreferences,
  onSavePreferences,
  onReset,
}: LocalPicksFiltersProps) {
  return (
    <section
      aria-label="Filter Local Picks"
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-4 sm:p-6"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Search picks"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search pottery, Baner, storytelling..."
        />

        <div className="min-w-0 space-y-2">
          <label htmlFor="localpicks-area" className="block text-sm font-medium text-text-primary">
            Area
          </label>
          <select
            id="localpicks-area"
            value={area}
            onChange={(e) => onAreaChange(e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
          >
            <option value="all">All Pune-region areas</option>
            {areas.map((areaOption) => (
              <option key={areaOption} value={areaOption}>
                {areaOption}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0 space-y-2">
          <label
            htmlFor="localpicks-category"
            className="block text-sm font-medium text-text-primary"
          >
            Category
          </label>
          <select
            id="localpicks-category"
            value={categorySlug}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0 space-y-2">
          <label
            htmlFor="localpicks-radius"
            className="block text-sm font-medium text-text-primary"
          >
            Distance radius
          </label>
          <select
            id="localpicks-radius"
            value={radius}
            onChange={(e) => onRadiusChange(e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
          >
            <option value="all">All distances</option>
            <option value="5000">Within 5 km</option>
            <option value="10000">Within 10 km</option>
            <option value="15000">Within 15 km</option>
            <option value="25000">Within 25 km</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Max budget (INR / person)"
          type="number"
          min={0}
          step={50}
          value={maxBudget}
          onChange={(e) => onMaxBudgetChange(e.target.value)}
          placeholder="e.g. 1000"
        />

        <div className="min-w-0 space-y-2">
          <label
            htmlFor="localpicks-duration"
            className="block text-sm font-medium text-text-primary"
          >
            Max duration
          </label>
          <select
            id="localpicks-duration"
            value={maxDuration}
            onChange={(e) => onMaxDurationChange(e.target.value)}
            className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary"
          >
            <option value="">Any duration</option>
            <option value="45">Up to 45 min</option>
            <option value="60">Up to 60 min</option>
            <option value="75">Up to 75 min</option>
            <option value="90">Up to 90 min</option>
            <option value="120">Up to 120 min</option>
          </select>
        </div>

        <fieldset className="min-w-0 space-y-2 border-0 p-0 m-0">
          <legend className="block text-sm font-medium text-text-primary">Crowd preference</legend>
          <div className="flex flex-wrap gap-2">
            {(["low", "moderate", "high"] as const).map((level) => {
              const active = crowdPreference === level;
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onCrowdChange(level)}
                  className={[
                    "rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-colors",
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                  ].join(" ")}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col justify-end gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text-primary">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => onVerifiedOnlyChange(e.target.checked)}
              className="h-4 w-4 rounded border-border-subtle accent-accent"
            />
            <span>Verified hosts only</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-text-muted">
            <input
              type="checkbox"
              checked={useDemoClock}
              onChange={(e) => onToggleDemoClock(e.target.checked)}
              className="h-4 w-4 rounded border-border-subtle accent-accent"
            />
            <span>Pin fixed demo clock ({LOCALPICKS_DEMO_CLOCK_ISO.slice(0, 10)})</span>
          </label>
        </div>
      </div>

      {tags.length > 0 ? (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              Interest Tags (Cultural tags boost authenticity heuristic)
            </span>
            {selectedTagIds.length > 0 ? (
              <Badge variant="accent">{selectedTagIds.length} selected</Badge>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const selected = selectedTagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onToggleTag(tag.id)}
                  className={[
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    selected
                      ? "border-accent bg-accent text-white"
                      : "border-border-subtle bg-surface text-text-primary hover:bg-surface-muted",
                  ].join(" ")}
                >
                  {tag.name}
                  {tag.isCultural ? " ★" : ""}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onUseMyLocation}>
            Use my location
          </Button>
          {isAuthenticated ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={onLoadPreferences}
                disabled={isPrefsBusy}
              >
                Load my preferences
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onSavePreferences}
                isLoading={isPrefsBusy}
              >
                Save preferences
              </Button>
            </>
          ) : null}
        </div>

        <Button variant="ghost" size="sm" onClick={onReset}>
          Reset filters
        </Button>
      </div>

      {geoMessage ? <p className="text-xs text-text-muted">{geoMessage}</p> : null}
      {prefsStatusMessage ? (
        <p className="text-xs font-medium text-accent">{prefsStatusMessage}</p>
      ) : null}
    </section>
  );
}
