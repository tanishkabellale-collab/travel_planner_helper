import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { ErrorState } from "@/components/ui/StateViews";
import { PowerMapDetailView } from "@/features/powermap/components/PowerMapDetailView";
import {
  fetchCountryPlugGuides,
  fetchPowerMapLocationById,
  fetchPowerMapReports,
} from "@/features/powermap/lib/powermap-queries";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface PowerMapDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PowerMapDetailPage({ params }: PowerMapDetailPageProps) {
  const { id } = await params;

  const [{ isConfigured, user }, spotOutcome, guidesOutcome] = await Promise.all([
    getCurrentUser(),
    fetchPowerMapLocationById(id)
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
    fetchCountryPlugGuides()
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
  ]);

  if (!spotOutcome.ok) {
    return (
      <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
        <PageContainer>
          <ErrorState
            title="PowerMap details unavailable"
            message={getSafeClientErrorMessage(spotOutcome.error)}
            homeHref="/features/powermap"
          />
        </PageContainer>
      </AppShell>
    );
  }

  if (!spotOutcome.value) {
    notFound();
  }

  const reports = await fetchPowerMapReports(spotOutcome.value.id).catch(() => []);

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer>
        <PowerMapDetailView
          spot={spotOutcome.value}
          reports={reports}
          guides={guidesOutcome.ok ? guidesOutcome.value : []}
          guidesError={guidesOutcome.ok ? null : getSafeClientErrorMessage(guidesOutcome.error)}
          isSignedIn={Boolean(user)}
        />
      </PageContainer>
    </AppShell>
  );
}
