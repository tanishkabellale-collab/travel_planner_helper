import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { ErrorState } from "@/components/ui/StateViews";
import { CareDetailView } from "@/features/verified-care/components/CareDetailView";
import { queryVerifiedCareProviderById } from "@/features/verified-care/lib/care-queries";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface VerifiedCareDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function VerifiedCareDetailPage({ params }: VerifiedCareDetailPageProps) {
  const { id } = await params;

  const [{ isConfigured, user }, detailOutcome] = await Promise.all([
    getCurrentUser(),
    queryVerifiedCareProviderById(id)
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
  ]);

  if (!detailOutcome.ok) {
    return (
      <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
        <PageContainer>
          <ErrorState
            title="Provider profile unavailable"
            message={getSafeClientErrorMessage(detailOutcome.error)}
            homeHref="/features/verified-care"
          />
        </PageContainer>
      </AppShell>
    );
  }

  if (!detailOutcome.value) {
    notFound();
  }

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer>
        <CareDetailView
          provider={detailOutcome.value.provider}
          peerProviders={detailOutcome.value.peerProviders}
          demoAnchorDate={detailOutcome.value.demoAnchorDate}
          timezone={detailOutcome.value.timezone}
        />
      </PageContainer>
    </AppShell>
  );
}
