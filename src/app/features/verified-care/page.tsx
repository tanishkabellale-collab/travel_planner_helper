import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/StateViews";
import { CareExplorer } from "@/features/verified-care/components/CareExplorer";
import { queryVerifiedCareProviders } from "@/features/verified-care/lib/care-queries";
import {
  DEMO_ANCHOR_DATE,
  DEMO_TIMEZONE,
  parseCareSearchParams,
} from "@/features/verified-care/lib/care-validation";
import type { CareSearchResponse } from "@/features/verified-care/types";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface VerifiedCarePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function toUrlSearchParams(raw: Record<string, string | string[] | undefined>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") {
      params.set(key, value);
    }
  }
  return params;
}

export default async function VerifiedCarePage({ searchParams }: VerifiedCarePageProps) {
  const rawParams = await searchParams;
  const parsedFilters = parseCareSearchParams(toUrlSearchParams(rawParams));

  const [{ isConfigured, user }, queryOutcome] = await Promise.all([
    getCurrentUser(),
    queryVerifiedCareProviders(parsedFilters)
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
  ]);

  const initialData: CareSearchResponse = queryOutcome.ok
    ? queryOutcome.value
    : {
        results: [],
        specialties: [],
        areas: [],
        totalCatalogCount: 0,
        eligibleCount: 0,
        excludedOverBudgetCount: 0,
        excludedUnknownFeeCount: 0,
        spatialEngine: "none",
        demoAnchorDate: DEMO_ANCHOR_DATE,
        timezone: DEMO_TIMEZONE,
      };

  const initialError = queryOutcome.ok ? null : getSafeClientErrorMessage(queryOutcome.error);

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow="Feature #4 · VerifiedCareFinder"
          title="Verified Care & Official Facilities"
          description="Browse officially sourced government healthcare facilities across six Indian states, with an optional Demo Simulator kept separate for previewing cost and slot workflows."
          actions={<Badge variant="success">Official Facilities · Demo Separate</Badge>}
        />

        <Suspense fallback={<LoadingState label="Loading VerifiedCareFinder" rows={5} />}>
          <CareExplorer initialData={initialData} initialError={initialError} />
        </Suspense>
      </PageContainer>
    </AppShell>
  );
}
