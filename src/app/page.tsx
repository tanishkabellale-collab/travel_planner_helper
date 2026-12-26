import { AssamHero } from "@/components/landing/AssamHero";
import { AssamRiverStorySection } from "@/components/landing/AssamRiverStorySection";
import { CategoryExplorerSection } from "@/components/landing/CategoryExplorerSection";
import { DiscoverMaharashtraSection } from "@/components/landing/DiscoverMaharashtraSection";
import { HelpNowSection } from "@/components/landing/HelpNowSection";
import { MaharashtraHero } from "@/components/landing/MaharashtraHero";
import { TrustPhilosophySection } from "@/components/landing/TrustPhilosophySection";
import { AppShell } from "@/components/layout/AppShell";
import { LinkButton } from "@/components/ui/Button";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams?: Promise<{ state?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = searchParams ? await searchParams : {};
  const activeState = resolveSupportedState(params.state);
  const { isConfigured, user, sessionExpired } = await getCurrentUser();
  const userEmail = user?.email ?? null;

  return (
    <AppShell userEmail={userEmail} isAuthConfigured={isConfigured} stateTheme={activeState}>
      {sessionExpired ? (
        <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6">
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
        </div>
      ) : null}

      {activeState === "assam" ? (
        <>
          <AssamHero userEmail={userEmail} />
          <CategoryExplorerSection />
          <DiscoverMaharashtraSection key={activeState} stateId={activeState} />
          <AssamRiverStorySection />
        </>
      ) : (
        <>
          <MaharashtraHero userEmail={userEmail} />
          <DiscoverMaharashtraSection key={activeState} stateId={activeState} />
          <CategoryExplorerSection />
        </>
      )}

      <TrustPhilosophySection />
      <HelpNowSection />
    </AppShell>
  );
}
