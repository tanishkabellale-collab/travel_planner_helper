import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { VerifiedReviewsExplorer } from "@/features/verified-reviews/components/VerifiedReviewsExplorer";
import { readPersistedStateCookie } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function VerifiedReviewsPage() {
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
          eyebrow="Feature 11 · Eat & Explore"
          title="Verified Reviews & Trust Score"
          description="Heuristic review trust signals flagging burst submissions, duplicate text, rating anomalies, and missing evidence for human moderator review."
          actions={<Badge variant="amber">Prototype Demo</Badge>}
        />
        <ErrorBoundary title="Review Trust temporarily unavailable">
          <VerifiedReviewsExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
