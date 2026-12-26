import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import { VisaCheckerExplorer } from "@/features/visa-checker/components/VisaCheckerExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface VisaCheckerPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function VisaCheckerPage({ searchParams }: VisaCheckerPageProps) {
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
          eyebrow="Feature 14 · Plan & Entry Requirements"
          title="Visa, Entry & Permits"
          description="Check entry requirements, visa references and selected domestic permits using official-source data."
          actions={<Badge variant="accent">Official MEA, MHA &amp; ILP Sources</Badge>}
        />

        <ErrorBoundary title="Visa & Entry guide unavailable">
          <Suspense fallback={<LoadingState label="Loading Visa & Entry checker..." rows={5} />}>
            <VisaCheckerExplorer evaluatedAtIso={evaluatedAtIso} />
          </Suspense>
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
