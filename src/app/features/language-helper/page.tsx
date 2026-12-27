import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LanguageHelperExplorer } from "@/features/language-helper/components/LanguageHelperExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface LanguageHelperPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LanguageHelperPage({ searchParams }: LanguageHelperPageProps) {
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
          eyebrow="Feature 9 · Smart Travel Phrasebook"
          title="Language & Phrase Helper"
          description="Essential travel, dietary, medical, and emergency phrases with pronunciation guides, Show-Local cards, and honest native-review verification indicators."
          actions={<Badge variant="amber">Needs verification</Badge>}
        />
        <ErrorBoundary title="Phrasebook temporarily unavailable">
          <LanguageHelperExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
