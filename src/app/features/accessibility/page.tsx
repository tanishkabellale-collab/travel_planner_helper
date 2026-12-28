import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { AccessibilityExplorer } from "@/features/accessibility/components/AccessibilityExplorer";
import { readPersistedStateCookie } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AccessibilityPage() {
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
          eyebrow="Feature 16 · Safety & Health"
          title="Accessibility Finder"
          description="Structured mobility, vision, hearing, and sensory criteria with explicit verification status distinguishing existence from proof."
          actions={<Badge variant="amber">Prototype Criteria</Badge>}
        />
        <ErrorBoundary title="Accessibility Finder temporarily unavailable">
          <AccessibilityExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
