import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/StateViews";
import { LocalPicksExplorer } from "@/features/localpicks/components/LocalPicksExplorer";
import { queryRankedLocalPicks } from "@/features/localpicks/lib/localpicks-repository";
import { parseLocalPickSearchParams } from "@/features/localpicks/lib/localpicks-validation";
import type { LocalPickCatalogResponse } from "@/features/localpicks/types";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface LocalPicksPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function toUrlSearchParams(raw: Record<string, string | string[] | undefined>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") {
      params.set(key, value);
    } else if (Array.isArray(value) && typeof value[0] === "string") {
      params.set(key, value[0]);
    }
  }
  return params;
}

export default async function LocalPicksPage({ searchParams }: LocalPicksPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const urlParams = toUrlSearchParams(resolvedParams);
  const { isConfigured, user } = await getCurrentUser();
  const isAdmin =
    typeof user?.app_metadata?.role === "string" && user.app_metadata.role === "admin";

  let initialData: LocalPickCatalogResponse | null = null;
  let initialError: string | null = null;

  try {
    const filters = parseLocalPickSearchParams(urlParams, {
      defaultAsOf: new Date().toISOString(),
    });
    initialData = await queryRankedLocalPicks(filters);
  } catch (err) {
    initialError = getSafeClientErrorMessage(err);
  }

  const activeDataset = (urlParams.get("dataset") ?? "official").trim().toLowerCase();
  const headerBadge =
    activeDataset === "demo" ? (
      <Badge variant="amber">Synthetic Demo Dataset</Badge>
    ) : activeDataset === "all" ? (
      <Badge variant="navy">Official &amp; Demo Datasets</Badge>
    ) : (
      <Badge variant="success">Verified Official Dataset</Badge>
    );

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow="Feature 06 · Cultural Discovery"
          title="Local Picks"
          description="Explore verified six-state attractions alongside optional synthetic demo experiences with transparent deterministic ranking and crowd freshness."
          actions={headerBadge}
        />

        <Suspense fallback={<LoadingState label="Loading Local Picks explorer..." rows={5} />}>
          <LocalPicksExplorer
            initialData={initialData}
            initialError={initialError}
            isAuthenticated={Boolean(user)}
            isAdmin={isAdmin}
          />
        </Suspense>
      </PageContainer>
    </AppShell>
  );
}
