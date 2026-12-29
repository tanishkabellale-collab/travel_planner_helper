import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { TrueCostExplorer } from "@/features/true-cost/components/TrueCostExplorer";
import { readPersistedStateCookie } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function TrueCostPage() {
  const { isConfigured, user } = await getCurrentUser();
  const stateTheme = (await readPersistedStateCookie()) ?? "maharashtra";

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
          description="Itemized trip, transport, accommodation, tax, hidden-fee, and contingency cost estimator powered by the ported calculationEngine."
          actions={<Badge variant="amber">Estimated</Badge>}
        />
        <ErrorBoundary title="True Cost Calculator unavailable">
          <TrueCostExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
