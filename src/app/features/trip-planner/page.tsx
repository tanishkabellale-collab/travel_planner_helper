import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { TripPlannerExplorer } from "@/features/trip-planner/components/TripPlannerExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface TripPlannerPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TripPlannerPage({ searchParams }: TripPlannerPageProps) {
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
          eyebrow="Feature 10 · Plan"
          title="Trip Planner & Itinerary"
          description="Organize multi-day trips, detect schedule overlaps, track estimated spend, and export offline JSON backups."
          actions={<Badge variant="neutral">Saved on Device</Badge>}
        />
        <ErrorBoundary title="Trip Planner unavailable">
          <TripPlannerExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
