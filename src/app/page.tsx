import { ExploreSearchHero } from "@/components/dashboard/ExploreSearchHero";
import { ModuleGrid } from "@/components/dashboard/ModuleGrid";
import { NearbyMapPreview } from "@/components/dashboard/NearbyMapPreview";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { LinkButton } from "@/components/ui/Button";
import { fetchConnectivityLocations } from "@/features/connectivity/lib/connectivity-queries";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ isConfigured, user, sessionExpired }, previewOutcome] = await Promise.all([
    getCurrentUser(),
    fetchConnectivityLocations({ query: "", filter: "all" })
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
  ]);

  const userEmail = user?.email ?? null;
  const previewLocations = previewOutcome.ok ? previewOutcome.value.locations : [];
  const previewError = previewOutcome.ok ? null : getSafeClientErrorMessage(previewOutcome.error);

  return (
    <AppShell userEmail={userEmail} isAuthConfigured={isConfigured}>
      <PageContainer className="space-y-8">
        {sessionExpired ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface-elevated p-4 text-sm"
          >
            <p className="text-text-primary">
              Your previous session expired. Sign in again to restore authenticated access.
            </p>
            <LinkButton href="/login" variant="primary" size="sm">
              Sign in
            </LinkButton>
          </div>
        ) : null}

        <ExploreSearchHero userEmail={userEmail} />

        <ModuleGrid />

        <NearbyMapPreview locations={previewLocations} errorMessage={previewError} />
      </PageContainer>
    </AppShell>
  );
}
