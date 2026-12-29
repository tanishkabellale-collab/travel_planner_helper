import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { FairPriceExplorer } from "@/features/fair-price/components/FairPriceExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface FairPricePageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function FairPricePage({ searchParams }: FairPricePageProps) {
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
          eyebrow="Feature 8 · Move"
          title="Fair Price & Scam Guide"
          description="Check quotes against clearly labelled demo benchmarks, estimate metered fares using official tariff inputs, and spot common tourist scams."
          actions={<Badge variant="amber">Demo Data / Awareness</Badge>}
        />
        <ErrorBoundary title="Fair Price Guide unavailable">
          <FairPriceExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
