import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/StateViews";
import { ConnectivityFinder } from "@/features/connectivity/components/ConnectivityFinder";
import {
  fetchConnectivityLocations,
  fetchConnectivityPlans,
} from "@/features/connectivity/lib/connectivity-queries";
import {
  isConnectivityFilter,
  PUNE_MAP_CENTER,
} from "@/features/connectivity/lib/connectivity-service";
import type {
  ConnectivityFilter,
  ConnectivityLocation,
  DemoConnectivityPlan,
  SpatialQueryEngine,
} from "@/features/connectivity/types";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface ConnectivityPageProps {
  searchParams: Promise<{ q?: string; type?: string; nearby?: string }>;
}

export default async function ConnectivityPage({ searchParams }: ConnectivityPageProps) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const filter: ConnectivityFilter = isConnectivityFilter(params.type) ? params.type : "all";
  const nearbyMode = params.nearby === "1";

  const [{ isConfigured, user }, locationsOutcome, plansOutcome] = await Promise.all([
    getCurrentUser(),
    fetchConnectivityLocations(
      { query, filter },
      nearbyMode
        ? { lat: PUNE_MAP_CENTER.lat, lng: PUNE_MAP_CENTER.lng, radiusMeters: 15000 }
        : undefined,
    )
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
    fetchConnectivityPlans()
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
  ]);

  const initialLocations: readonly ConnectivityLocation[] = locationsOutcome.ok
    ? locationsOutcome.value.locations
    : [];
  const initialSpatialEngine: SpatialQueryEngine = locationsOutcome.ok
    ? locationsOutcome.value.spatialEngine
    : "none";
  const initialLocationsError = locationsOutcome.ok
    ? null
    : getSafeClientErrorMessage(locationsOutcome.error);

  const initialPlans: readonly DemoConnectivityPlan[] = plansOutcome.ok ? plansOutcome.value : [];
  const initialPlansError = plansOutcome.ok ? null : getSafeClientErrorMessage(plansOutcome.error);

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow="Feature #1 · Smart Connectivity Finder"
          title="Stay Connected"
          description="Find reliable internet wherever you go."
          actions={<Badge variant="accent">Supabase Integrated</Badge>}
        />

        <Suspense fallback={<LoadingState label="Loading connectivity finder" rows={5} />}>
          <ConnectivityFinder
            initialLocations={initialLocations}
            initialPlans={initialPlans}
            initialLocationsError={initialLocationsError}
            initialPlansError={initialPlansError}
            initialSpatialEngine={initialSpatialEngine}
          />
        </Suspense>
      </PageContainer>
    </AppShell>
  );
}
