import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { FairPriceExplorer } from "@/features/fair-price/components/FairPriceExplorer";
import { readPersistedStateCookie } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function FairPricePage() {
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
          eyebrow="Feature 8 · Move"
          title="Fair Price & Scam Guide"
          description="Fair-price quote checker, demo transport fare estimator, and common tourist scam advisories powered by the ported pricingEngine."
          actions={<Badge variant="amber">Demo Data</Badge>}
        />
        <ErrorBoundary title="Fair Price Guide unavailable">
          <FairPriceExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
