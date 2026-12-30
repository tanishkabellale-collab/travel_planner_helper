import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import { FlightAssistExplorer } from "@/features/flight-assist/components/FlightAssistExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Flight Delay, Refund & Baggage Rights (DGCA) | Safar Go",
  description:
    "Check Indian DGCA CAR passenger rights, Rs. 20,000 domestic & 1,519 SDR international baggage caps, AirSewa steps, and generate a formal complaint letter.",
  openGraph: {
    title: "Flight & Baggage Assist (DGCA Rules) — Safar Go",
    description:
      "Know your exact compensation rule and draft a ready-to-send airline Nodal Officer / AirSewa complaint in seconds.",
    type: "website",
  },
};

export const dynamic = "force-dynamic";

interface FlightAssistPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function FlightAssistPage({ searchParams }: FlightAssistPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const rawState =
    typeof resolvedParams.state === "string"
      ? resolvedParams.state
      : Array.isArray(resolvedParams.state)
        ? resolvedParams.state[0]
        : undefined;
  const stateTheme = resolveSupportedState(rawState);

  const { isConfigured, user } = await getCurrentUser();
  const evaluatedAtIso = new Date().toISOString();

  return (
    <AppShell
      userEmail={user?.email ?? null}
      isAuthConfigured={isConfigured}
      stateTheme={stateTheme}
    >
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow="Feature 15 · Move & Disruption Help"
          title="Flight & Baggage Assist"
          description="Check Indian DGCA CAR passenger rights, documentation checklists, refund conditions, and AirSewa grievance steps across delays, cancellations, denied boarding, downgrades, and baggage issues."
          actions={<Badge variant="accent">Official DGCA &amp; AirSewa Rules</Badge>}
        />

        <ErrorBoundary title="Flight Assist guide unavailable">
          <Suspense fallback={<LoadingState label="Loading Flight & Baggage Assist..." rows={5} />}>
            <FlightAssistExplorer evaluatedAtIso={evaluatedAtIso} />
          </Suspense>
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
