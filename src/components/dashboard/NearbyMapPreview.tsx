"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState, ErrorState } from "@/components/ui/StateViews";
import { ConnectivityMap } from "@/features/connectivity/components/ConnectivityMap";
import type { ConnectivityLocation } from "@/features/connectivity/types";

interface NearbyMapPreviewProps {
  locations: readonly ConnectivityLocation[];
  errorMessage?: string | null;
}

export function NearbyMapPreview({ locations, errorMessage = null }: NearbyMapPreviewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(locations[0]?.id ?? null);
  const selectedSpot = locations.find((spot) => spot.id === selectedId) ?? locations[0];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Nearby Connectivity Map Preview</CardTitle>
            <Badge variant="amber">Pune Demo Data</Badge>
          </div>
          <CardDescription className="mt-1">
            Preview Pune connectivity spots loaded from Supabase on OpenStreetMap or open the full
            interactive finder.
          </CardDescription>
        </div>

        <LinkButton href="/connectivity" variant="primary" size="sm">
          Open Smart Connectivity
        </LinkButton>
      </CardHeader>

      <CardContent>
        {errorMessage ? (
          <ErrorState
            title="Connectivity preview unavailable"
            message={errorMessage}
            homeHref="/connectivity"
          />
        ) : locations.length === 0 ? (
          <EmptyState
            title="No connectivity spots published yet"
            description="Apply the Phase 1.3 seed script to load the Pune demonstration locations."
            actionLabel="Open Smart Connectivity"
            actionHref="/connectivity"
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <ConnectivityMap
                locations={locations}
                selectedId={selectedSpot?.id ?? null}
                onSelect={setSelectedId}
                heightClass="h-[260px] sm:h-[300px]"
              />
            </div>

            {selectedSpot ? (
              <div className="rounded-xl border border-border-subtle bg-surface p-4 lg:col-span-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="navy">{selectedSpot.category}</Badge>
                  <Badge variant="amber">
                    {selectedSpot.isDemo ? "Demo" : selectedSpot.provenance}
                  </Badge>
                </div>
                <h3 className="mt-3 text-base font-semibold text-navy-brand">
                  {selectedSpot.name}
                </h3>
                <p className="mt-1 text-xs font-medium text-text-muted">{selectedSpot.area}</p>
                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-text-muted">Speed</dt>
                    <dd className="font-semibold text-text-primary">
                      {selectedSpot.speedMbps.label}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-text-muted">Reliability</dt>
                    <dd className="font-semibold text-text-primary">
                      {selectedSpot.reliabilityScore}%
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-text-muted">Security</dt>
                    <dd className="truncate text-text-primary">{selectedSpot.security.summary}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <LinkButton
                    href={`/connectivity/${selectedSpot.slug}`}
                    variant="outline"
                    size="sm"
                  >
                    View Details
                  </LinkButton>
                  <LinkButton
                    href={`/connectivity?spot=${encodeURIComponent(selectedSpot.id)}`}
                    variant="primary"
                    size="sm"
                  >
                    Explore All
                  </LinkButton>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
