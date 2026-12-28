import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { SoloCompanionsExplorer } from "@/features/solo-companions/components/SoloCompanionsExplorer";
import { readPersistedStateCookie } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function SoloCompanionsPage() {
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
          eyebrow="Feature 18 · Safety & Health"
          title="Solo Traveler Companions"
          description="Age-aware safety gate for opt-in adult companion discovery with strict minor protection and safe planning alternatives."
          actions={<Badge variant="danger">Meetups Disabled</Badge>}
        />
        <ErrorBoundary title="Solo Traveler Companions temporarily unavailable">
          <SoloCompanionsExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
