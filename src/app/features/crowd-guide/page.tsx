import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { CrowdGuideExplorer } from "@/features/crowd-guide/components/CrowdGuideExplorer";
import { readPersistedStateCookie } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CrowdGuidePage() {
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
          eyebrow="Feature 13 · Plan"
          title="Crowd & Overtourism Guide"
          description="Freshness-gated crowd levels and sample-count thresholds separating live observations from historical patterns and unknown states."
          actions={<Badge variant="amber">Demo Data</Badge>}
        />
        <ErrorBoundary title="Crowd Guide temporarily unavailable">
          <CrowdGuideExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
