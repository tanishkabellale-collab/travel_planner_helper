import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { HelpNowExplorer } from "@/features/help-now/components/HelpNowExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface HelpNowPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HelpNowPage({ searchParams }: HelpNowPageProps) {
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
          eyebrow="Feature 20 · Money & Help"
          title="Help Now / Emergency Support"
          description="Problem-first escalation guidance, official emergency numbers, verified consular portals, and private incident notes."
          actions={<Badge variant="accent">Official Portals / Local Notes</Badge>}
        />
        <ErrorBoundary title="Help Now guide unavailable">
          <HelpNowExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
