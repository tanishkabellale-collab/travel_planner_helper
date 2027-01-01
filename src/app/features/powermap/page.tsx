import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/StateViews";
import { PowerMapExplorer } from "@/features/powermap/components/PowerMapExplorer";
import {
  fetchCountryPlugGuides,
  fetchPowerMapLocations,
} from "@/features/powermap/lib/powermap-queries";
import {
  isAccessFilter,
  isPortFilter,
  isStatusFilter,
  POWERMAP_CENTER,
} from "@/features/powermap/lib/powermap-service";
import type {
  ChargingAccessFilter,
  ChargingPortFilter,
  ChargingStatusFilter,
  CountryPlugGuide,
  PowerMapLocation,
  SpatialQueryEngine,
} from "@/features/powermap/types";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface PowerMapPageProps {
  searchParams: Promise<{
    q?: string;
    port?: string;
    access?: string;
    status?: string;
    nearby?: string;
    lat?: string;
    lng?: string;
  }>;
}

export default async function PowerMapPage({ searchParams }: PowerMapPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const port: ChargingPortFilter = isPortFilter(params.port) ? params.port : "all";
  const access: ChargingAccessFilter = isAccessFilter(params.access) ? params.access : "all";
  const status: ChargingStatusFilter = isStatusFilter(params.status) ? params.status : "all";
  const nearbyMode = params.nearby === "1";

  const parsedLat = Number(params.lat);
  const parsedLng = Number(params.lng);
  const hasValidCoords =
    nearbyMode &&
    params.lat !== undefined &&
    params.lng !== undefined &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const nearbyCoords = nearbyMode
    ? {
        lat: hasValidCoords ? parsedLat : POWERMAP_CENTER.lat,
        lng: hasValidCoords ? parsedLng : POWERMAP_CENTER.lng,
        radiusMeters: 15000,
      }
    : undefined;

  const [{ isConfigured, user }, locationsOutcome, guidesOutcome] = await Promise.all([
    getCurrentUser(),
    fetchPowerMapLocations({ query, port, access, status, dataset: "demo" }, nearbyCoords)
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
    fetchCountryPlugGuides()
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
  ]);

  const initialLocations: readonly PowerMapLocation[] = locationsOutcome.ok
    ? locationsOutcome.value.locations
    : [];
  const initialSpatialEngine: SpatialQueryEngine = locationsOutcome.ok
    ? locationsOutcome.value.spatialEngine
    : "none";
  const initialLocationsError = locationsOutcome.ok
    ? null
    : getSafeClientErrorMessage(locationsOutcome.error);

  const initialGuides: readonly CountryPlugGuide[] = guidesOutcome.ok ? guidesOutcome.value : [];
  const initialGuidesError = guidesOutcome.ok
    ? null
    : getSafeClientErrorMessage(guidesOutcome.error);

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow="Feature #3 · PowerMap"
          title="Mobile Phone Charging Finder"
          description="Find verified public phone-charging points across six Indian states — prioritizing tourist attractions, railway stations, bus stands, and transit hubs — with an optional Pune demo simulator and country plug guides."
          actions={<Badge variant="success">Six-State Mobile Charging</Badge>}
        />

        <Suspense fallback={<LoadingState label="Loading PowerMap" rows={5} />}>
          <PowerMapExplorer
            initialLocations={initialLocations}
            initialGuides={initialGuides}
            initialLocationsError={initialLocationsError}
            initialGuidesError={initialGuidesError}
            initialSpatialEngine={initialSpatialEngine}
          />
        </Suspense>
      </PageContainer>
    </AppShell>
  );
}
