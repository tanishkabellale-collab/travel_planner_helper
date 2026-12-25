"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { SearchIcon } from "@/components/ui/Icons";
import { ErrorState } from "@/components/ui/StateViews";
import type { CountryPlugGuide } from "@/features/powermap/types";

interface CountryPlugGuideSectionProps {
  guides: readonly CountryPlugGuide[];
  guidesError?: string | null;
}

export function CountryPlugGuideSection({
  guides,
  guidesError = null,
}: CountryPlugGuideSectionProps) {
  const [countrySearch, setCountrySearch] = useState("");

  const filteredGuides = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) {
      return guides;
    }
    return guides.filter(
      (guide) =>
        guide.countryName.toLowerCase().includes(q) ||
        guide.countryCode.toLowerCase().includes(q) ||
        guide.plugTypes.some((p) => p.toLowerCase().includes(q)),
    );
  }, [guides, countrySearch]);

  return (
    <section aria-labelledby="plug-guide-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="plug-guide-heading" className="text-lg font-semibold text-navy-brand">
            Country Plug Compatibility Guide
          </h2>
          <p className="text-sm text-text-muted">
            Check socket standards, voltage, frequency, and adapter notes before traveling.
          </p>
        </div>
        <Badge variant="amber">Demo Reference</Badge>
      </div>

      {guidesError ? (
        <ErrorState title="Plug compatibility guides unavailable" message={guidesError} />
      ) : (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Global Socket Standards ({filteredGuides.length})</CardTitle>
              <CardDescription>
                Filter by country name or plug letter (e.g. Type G, Type A, Japan, India).
              </CardDescription>
            </div>

            <div className="relative w-full sm:w-64">
              <label htmlFor="plug-country-search" className="sr-only">
                Filter country plug guides
              </label>
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                id="plug-country-search"
                type="search"
                value={countrySearch}
                onChange={(event) => setCountrySearch(event.target.value)}
                placeholder="Filter country or plug..."
                className="w-full rounded-xl border border-border-subtle bg-surface py-2 pr-3 pl-9 text-xs text-text-primary placeholder:text-text-muted/80"
              />
            </div>
          </CardHeader>

          <CardContent>
            {filteredGuides.length === 0 ? (
              <p className="rounded-xl border border-border-subtle bg-surface p-4 text-xs text-text-muted">
                No matching country plug guides found.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGuides.map((guide) => (
                  <div
                    key={guide.id}
                    className="rounded-xl border border-border-subtle bg-surface p-4 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[11px] font-semibold text-accent">
                          {guide.countryCode}
                        </p>
                        <h3 className="text-sm font-semibold text-navy-brand">
                          {guide.countryName}
                        </h3>
                      </div>
                      <Badge variant={guide.adapterNeededFromIndia ? "amber" : "success"}>
                        {guide.adapterNeededFromIndia ? "Adapter Needed" : "Direct Fit (IN)"}
                      </Badge>
                    </div>

                    <dl className="mt-3 space-y-1 text-text-muted">
                      <div className="flex justify-between gap-2">
                        <dt>Plugs</dt>
                        <dd className="font-mono font-medium text-text-primary">
                          {guide.plugTypes.join(", ")}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>Power</dt>
                        <dd className="font-mono font-medium text-text-primary">
                          {guide.voltage} · {guide.frequency}
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-2 leading-relaxed text-text-muted">{guide.adapterNotes}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
