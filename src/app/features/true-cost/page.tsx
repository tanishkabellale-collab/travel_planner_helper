import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { TrueCostExplorer } from "@/features/true-cost/components/TrueCostExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface TrueCostPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TrueCostPage({ searchParams }: TrueCostPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const rawState =
    typeof resolvedParams.state === "string"
      ? resolvedParams.state
      : Array.isArray(resolvedParams.state)
        ? resolvedParams.state[0]
        : undefined;
  const stateTheme = resolveSupportedState(rawState);
  const { isConfigured, user } = await getCurrentUser();

  return (
    <AppShell
      userEmail={user?.email ?? null}
      isAuthConfigured={isConfigured}
      stateTheme={stateTheme}
    >
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow="Feature 7 · Money & Help"
          title="True Cost Calculator"
          description="Plan total trip spend including hidden card FX markups, platform fees, baggage, and an emergency buffer."
          actions={<Badge variant="amber">Estimated · User Input</Badge>}
        />
        <ErrorBoundary title="True Cost Calculator unavailable">
          <TrueCostExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
