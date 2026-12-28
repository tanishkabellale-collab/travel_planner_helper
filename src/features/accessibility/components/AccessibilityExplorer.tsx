"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import {
  ACCESSIBILITY_CRITERIA,
  ACCESSIBILITY_DEMO_NOTICE,
  ACCESSIBILITY_STATUS_META,
  type AccessibilityGroupId,
} from "@/features/accessibility/lib/accessibility-constants";

const GROUPS: readonly { id: "all" | AccessibilityGroupId; label: string }[] = [
  { id: "all", label: "All Criteria (17)" },
  { id: "mobility", label: "Mobility" },
  { id: "vision", label: "Vision" },
  { id: "hearing", label: "Hearing" },
  { id: "sensory", label: "Sensory" },
];

export function AccessibilityExplorer() {
  const [group, setGroup] = useState<"all" | AccessibilityGroupId>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set(["step-free", "ramp"]));

  const visibleCriteria = useMemo(
    () =>
      group === "all"
        ? ACCESSIBILITY_CRITERIA
        : ACCESSIBILITY_CRITERIA.filter((c) => c.group === group),
    [group],
  );

  function toggleKey(key: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/40 bg-amber-soft px-4 py-3 text-xs sm:text-sm"
      >
        <p className="text-navy-brand">{ACCESSIBILITY_DEMO_NOTICE}</p>
        <Badge variant="amber">Prototype Criteria</Badge>
      </div>

      <section className="space-y-4 rounded-2xl border border-border-subtle bg-surface-elevated p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={group === g.id}
                onClick={() => setGroup(g.id)}
                className={[
                  "min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors",
                  group === g.id
                    ? "border-navy-brand bg-navy-brand text-white"
                    : "border-border-subtle bg-surface text-text-primary hover:border-accent",
                ].join(" ")}
              >
                {g.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-text-muted">
            {selected.size} criteria selected
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCriteria.map((criterion) => {
            const active = selected.has(criterion.key);
            return (
              <button
                key={criterion.key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleKey(criterion.key)}
                className={[
                  "flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                  active
                    ? "border-navy-brand bg-navy-soft font-semibold text-navy-brand"
                    : "border-border-subtle bg-surface text-text-primary hover:border-accent",
                ].join(" ")}
              >
                <span>{criterion.label}</span>
                <span className="font-mono text-[10px] uppercase text-text-muted">
                  {criterion.group}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-border-subtle bg-surface-elevated p-5">
        <h2 className="text-base font-bold text-text-primary">
          Verification Status Taxonomy (Availability vs. Trust)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(ACCESSIBILITY_STATUS_META).map(([key, meta]) => (
            <div
              key={key}
              className="space-y-1.5 rounded-xl border border-border-subtle bg-surface p-3.5"
            >
              <Badge variant={meta.variant}>{meta.label}</Badge>
              <p className="text-xs leading-relaxed text-text-muted">{meta.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
