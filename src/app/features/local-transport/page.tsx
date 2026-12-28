import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LocalTransportExplorer } from "@/features/local-transport/components/LocalTransportExplorer";
import { readPersistedStateCookie } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function LocalTransportPage() {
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
          eyebrow="Feature 19 · Move"
          title="Local Transport & Navigation"
          description="Accessible local transit planning across 8 modes with explicit provenance distinguishing live feeds, schedules, estimates, and demo data."
          actions={<Badge variant="amber">Demo Data</Badge>}
        />
        <ErrorBoundary title="Local Transport temporarily unavailable">
          <LocalTransportExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
