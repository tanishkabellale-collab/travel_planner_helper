import { AssamHero } from "@/components/landing/AssamHero";
import { AssamRiverStorySection } from "@/components/landing/AssamRiverStorySection";
import { CategoryExplorerSection } from "@/components/landing/CategoryExplorerSection";
import { DiscoverMaharashtraSection } from "@/components/landing/DiscoverMaharashtraSection";
import { HelpNowSection } from "@/components/landing/HelpNowSection";
import { KeralaHero } from "@/components/landing/KeralaHero";
import { MaharashtraHero } from "@/components/landing/MaharashtraHero";
import { NationalHomepage } from "@/components/landing/NationalHomepage";
import { ScaffoldedStateBanner } from "@/components/landing/ScaffoldedStateBanner";
import { TrustPhilosophySection } from "@/components/landing/TrustPhilosophySection";
import { UttarPradeshHero } from "@/components/landing/UttarPradeshHero";
import { AppShell } from "@/components/layout/AppShell";
import { LinkButton } from "@/components/ui/Button";
import { resolveEffectiveState } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams?: Promise<{ state?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = searchParams ? await searchParams : {};
  const { explicitState, themeState } = await resolveEffectiveState(params.state);
  const { isConfigured, user, sessionExpired } = await getCurrentUser();
  const userEmail = user?.email ?? null;

  return (
    <AppShell
      userEmail={userEmail}
      isAuthConfigured={isConfigured}
      stateTheme={explicitState ?? themeState}
    >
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

      {explicitState === null ? (
        <NationalHomepage />
      ) : explicitState === "assam" ? (
        <>
          <AssamHero userEmail={userEmail} />
          <CategoryExplorerSection />
          <DiscoverMaharashtraSection key={explicitState} stateId={explicitState} />
          <AssamRiverStorySection />
          <TrustPhilosophySection />
          <HelpNowSection />
        </>
      ) : explicitState === "maharashtra" ? (
        <>
          <MaharashtraHero userEmail={userEmail} />
          <DiscoverMaharashtraSection key={explicitState} stateId={explicitState} />
          <CategoryExplorerSection />
          <TrustPhilosophySection />
          <HelpNowSection />
        </>
      ) : explicitState === "kerala" ? (
        <>
          <KeralaHero userEmail={userEmail} />
          <CategoryExplorerSection />
          <TrustPhilosophySection />
          <HelpNowSection />
        </>
      ) : explicitState === "uttar-pradesh" ? (
        <>
          <UttarPradeshHero userEmail={userEmail} />
          <CategoryExplorerSection />
          <TrustPhilosophySection />
          <HelpNowSection />
        </>
      ) : (
        <>
          <ScaffoldedStateBanner stateId={explicitState} />
          <CategoryExplorerSection />
          <TrustPhilosophySection />
          <HelpNowSection />
        </>
      )}
    </AppShell>
  );
}
