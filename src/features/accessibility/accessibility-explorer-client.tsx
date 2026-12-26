"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Accessibility, CheckCircle2, Ruler, ArrowRight } from "lucide-react";
import type { PlaceSummary } from "@/lib/types";
import { formatFactValue, formatShortDate } from "@/lib/utils";
import { StatusBadge, DemoBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/state-panels";
import { MotionReveal } from "@/components/motion-card";
import { Button } from "@/components/ui/button";

const ACCESS_CHIPS = [
  { id: "step_free", label: "Step-free entry" },
  { id: "ramp", label: "Ramp" },
  { id: "lift", label: "Elevator / lift" },
  { id: "accessible_toilet", label: "Accessible toilet" },
  { id: "parking", label: "Accessible parking" },
] as const;

export function AccessibilityExplorerClient({
  places,
}: {
  places: PlaceSummary[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [minDoorWidth, setMinDoorWidth] = useState<number>(0);

  function toggleChip(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  // Trust rule: exclude places whose status for a required filter is 'unknown' or null.
  const filtered = places.filter((place) => {
    const matchesChips = selected.every((key) => {
      const f = place.facts.find((x) => x.key === key);
      return f && f.status !== "unknown" && f.value === true;
    });
    if (!matchesChips) return false;

    if (minDoorWidth > 0) {
      const door = place.facts.find((x) => x.key === "door_width_cm");
      if (!door || door.status === "unknown" || typeof door.value !== "number") {
        return false;
      }
      return door.value >= minDoorWidth;
    }

    return true;
  });

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 lg:px-8 space-y-6">
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
            <Accessibility className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-[34px] font-bold leading-tight text-[var(--maroon)]">
              Accessibility Explorer
            </h1>
            <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
              Filter strictly by known accessibility facts including measured door
              width. Unknown entries are excluded — never assumed accessible.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Accessibility feature filters">
          {ACCESS_CHIPS.map((chip) => {
            const active = selected.includes(chip.id);
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleChip(chip.id)}
                className={`min-h-[44px] rounded-full border px-4 py-1.5 text-[14px] font-semibold transition-colors duration-150 cursor-pointer ${
                  active
                    ? "border-[var(--green)] bg-[var(--green)] text-[#FFF8EA]"
                    : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)] hover:bg-[#EFE0BF]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink)]">
            <Ruler className="h-4 w-4 text-[var(--maroon)]" aria-hidden="true" />
            <span>Minimum door width:</span>
            <select
              value={minDoorWidth}
              onChange={(e) => setMinDoorWidth(Number(e.target.value))}
              className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-white px-3 text-[15px] text-[var(--ink)]"
            >
              <option value={0}>Any / not filtered</option>
              <option value={80}>80 cm or wider</option>
              <option value={90}>90 cm or wider</option>
              <option value={95}>95 cm or wider</option>
            </select>
          </label>

          {selected.length > 0 || minDoorWidth > 0 ? (
            <button
              type="button"
              onClick={() => {
                setSelected([]);
                setMinDoorWidth(0);
              }}
              className="min-h-[44px] px-3 text-[14px] font-semibold text-[var(--maroon)] underline cursor-pointer"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {/* Reference landmark photo card */}
      <div className="gold-ornament-border grid grid-cols-1 overflow-hidden rounded-[16px] bg-[var(--card)] sm:grid-cols-[240px_1fr]">
        <div className="relative h-[160px] sm:h-auto">
          <Image
            src="/images/aga-khan-palace.webp"
            alt="Aga Khan Palace exterior in Pune"
            fill
            sizes="240px"
            className="object-cover"
          />
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            How we record access facts
          </p>
          <p className="mt-1 text-[15px] text-[var(--ink)]">
            An OpenStreetMap <code>wheelchair=yes</code> tag alone does{" "}
            <strong>not</strong> prove a ramp, lift, or door width. We leave
            every unmeasured field marked <strong>Unknown</strong> until a
            contributor measures it on site.
          </p>
          <p className="mt-2 text-[12px] text-[var(--ink-muted)]">
            Photo: Aga Khan Palace · Khushroo Cooper · CC BY-SA 2.0 (Wikimedia Commons)
          </p>
        </div>
      </div>

      <p className="text-[15px] font-semibold text-[var(--ink)] tabular-nums">
        {filtered.length} {filtered.length === 1 ? "place matches" : "places match"}
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching checked places"
          message="Places with Unknown values for your selected requirement or door width are hidden. Try lowering the door width or clearing a filter."
          actionLabel="Clear filters"
          onAction={() => {
            setSelected([]);
            setMinDoorWidth(0);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((place, idx) => {
            const accessFacts = place.facts.filter((f) =>
              ["step_free", "ramp", "lift", "accessible_toilet", "door_width_cm", "parking"].includes(f.key)
            );
            const checkedAt = accessFacts
              .map((f) => f.checked_at)
              .filter((x): x is string => Boolean(x))
              .sort()
              .at(-1);

            return (
              <MotionReveal key={place.id} index={idx}>
                <article className="gold-ornament-border flex h-full flex-col rounded-[16px] bg-[var(--card)] p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    {place.is_demo ? <DemoBadge /> : null}
                    <StatusBadge status={place.overall_status} />
                  </div>
                  <h2 className="mt-2 font-heading text-[26px] font-bold text-[var(--maroon)]">
                    {place.name}
                  </h2>
                  <p className="text-[14px] text-[var(--ink-muted)]">
                    {place.address ?? place.city}
                  </p>

                  <dl className="mt-4 grid grid-cols-2 gap-2 text-[14px]">
                    {["step_free", "ramp", "lift", "accessible_toilet", "door_width_cm", "parking"].map(
                      (key) => {
                        const f = place.facts.find((x) => x.key === key);
                        return (
                          <div
                            key={key}
                            className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--cream)] p-2.5"
                          >
                            <dt className="text-[12px] text-[var(--ink-muted)] capitalize">
                              {key.replace(/_/g, " ")}
                            </dt>
                            <dd className="font-bold text-[var(--ink)] tabular-nums">
                              {f ? formatFactValue(f.value, f.unit) : "Unknown"}
                            </dd>
                          </div>
                        );
                      }
                    )}
                  </dl>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                    <span className="inline-flex items-center gap-1 text-[13px] text-[var(--ink-muted)]">
                      <CheckCircle2 className="h-4 w-4 text-[var(--green)]" aria-hidden="true" />
                      Checked: {formatShortDate(checkedAt)}
                    </span>
                    <Button asChild variant="primary" size="sm">
                      <Link href={`/places/${place.id}`}>
                        Details
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </article>
              </MotionReveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
