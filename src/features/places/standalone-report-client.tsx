"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import type { PlaceSummary } from "@/lib/types";
import { ReportForm } from "./report-form";

export function StandaloneReportClient({
  places,
  initialPlaceId,
}: {
  places: PlaceSummary[];
  initialPlaceId?: string;
}) {
  const [selectedId, setSelectedId] = useState(
    initialPlaceId && places.some((p) => p.id === initialPlaceId)
      ? initialPlaceId
      : places[0]?.id ?? ""
  );

  const selected = places.find((p) => p.id === selectedId) ?? places[0];

  if (!selected) {
    return (
      <p className="rounded-[12px] border border-[var(--border)] bg-[var(--card)] p-6 text-[16px]">
        No places are available to report right now.
      </p>
    );
  }

  return (
    <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--gold)] bg-[var(--maroon)] text-[var(--gold)]">
          <Flag className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-heading text-[32px] font-bold leading-tight text-[var(--maroon)]">
            Report an issue or fact update
          </h1>
          <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
            Tell us what changed on the ground. Admins verify every report before
            a public fact changes.
          </p>
        </div>
      </div>

      <div className="mt-5">
        <label
          htmlFor="report-place-select"
          className="mb-1.5 block text-[15px] font-semibold text-[var(--ink)]"
        >
          Choose a place
        </label>
        <select
          id="report-place-select"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px] text-[var(--ink)]"
        >
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {p.city}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-5">
        <ReportForm key={selected.id} place={selected} />
      </div>
    </div>
  );
}
