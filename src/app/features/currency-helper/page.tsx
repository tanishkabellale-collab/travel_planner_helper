import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import { CurrencyHelperExplorer } from "@/features/currency-helper/components/CurrencyHelperExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface CurrencyHelperPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CurrencyHelperPage({ searchParams }: CurrencyHelperPageProps) {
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
          eyebrow="Feature 12 · Money & Help"
          title="Currency & Payment Helper"
          description="Estimate card forex charges using official HDFC/ICICI/SBI schedules, live indicative rates (incl. AED), RBI LRS & TCS rules, and UPI verification notes."
          actions={<Badge variant="accent">Official RBI &amp; Bank Schedules</Badge>}
        />

        <ErrorBoundary title="Currency & Payment Helper unavailable">
          <Suspense
            fallback={<LoadingState label="Loading Currency & Payment Helper..." rows={5} />}
          >
            <CurrencyHelperExplorer evaluatedAtIso={evaluatedAtIso} />
          </Suspense>
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
