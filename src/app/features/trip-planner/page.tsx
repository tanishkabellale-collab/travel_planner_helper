import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { TripPlannerExplorer } from "@/features/trip-planner/components/TripPlannerExplorer";
import { readPersistedStateCookie } from "@/lib/state-server";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function TripPlannerPage() {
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
          eyebrow="Feature 10 · Plan"
          title="Trip Planner / Itinerary"
          description="Day-plan itinerary builder with time-overlap detection, reordering, and cost summation powered by the ported tripPlannerUtils engine."
          actions={<Badge variant="amber">Saved Locally</Badge>}
        />
        <ErrorBoundary title="Trip Planner unavailable">
          <TripPlannerExplorer />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
