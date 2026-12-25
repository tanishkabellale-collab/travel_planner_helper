import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { ErrorState } from "@/components/ui/StateViews";
import { ConnectivityDetailView } from "@/features/connectivity/components/ConnectivityDetailView";
import {
  fetchConnectivityLocationById,
  fetchConnectivityPlans,
} from "@/features/connectivity/lib/connectivity-queries";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface ConnectivityDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ConnectivityDetailPage({ params }: ConnectivityDetailPageProps) {
  const { id } = await params;

  const [{ isConfigured, user }, spotOutcome, plansOutcome] = await Promise.all([
    getCurrentUser(),
    fetchConnectivityLocationById(id)
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
    fetchConnectivityPlans()
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
  ]);

  if (!spotOutcome.ok) {
    return (
      <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
        <PageContainer>
          <ErrorState
            title="Connectivity details unavailable"
            message={getSafeClientErrorMessage(spotOutcome.error)}
            homeHref="/connectivity"
          />
        </PageContainer>
      </AppShell>
    );
  }

  if (!spotOutcome.value) {
    notFound();
  }

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer>
        <ConnectivityDetailView
          spot={spotOutcome.value}
          plans={plansOutcome.ok ? plansOutcome.value : []}
          plansError={plansOutcome.ok ? null : getSafeClientErrorMessage(plansOutcome.error)}
        />
      </PageContainer>
    </AppShell>
  );
}
