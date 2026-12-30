import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import { TravelInsuranceExplorer } from "@/features/travel-insurance/components/TravelInsuranceExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface TravelInsurancePageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TravelInsurancePage({ searchParams }: TravelInsurancePageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const rawState =
    typeof resolvedParams.state === "string"
      ? resolvedParams.state
      : Array.isArray(resolvedParams.state)
        ? resolvedParams.state[0]
        : undefined;
  const stateTheme = resolveSupportedState(rawState);

  const { isConfigured, user } = await getCurrentUser();
  const evaluatedAtIso = new Date().toISOString();

  return (
    <AppShell
      userEmail={user?.email ?? null}
      isAuthConfigured={isConfigured}
      stateTheme={stateTheme}
    >
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow="Feature 17 · Safety & Health"
          title="Travel Insurance Guide & Wording Comparison"
          description="Plain-language comparison extracted from eight official Indian insurer policy wordings and Customer Information Sheets (older/UAT/CIS copies flagged for verification). No premiums, rankings, recommendations, or sales."
          actions={<Badge variant="accent">Official Policy Wordings &amp; IRDAI</Badge>}
        />

        <ErrorBoundary title="Travel Insurance guide unavailable">
          <Suspense fallback={<LoadingState label="Loading Travel Insurance guide..." rows={5} />}>
            <TravelInsuranceExplorer evaluatedAtIso={evaluatedAtIso} />
          </Suspense>
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
