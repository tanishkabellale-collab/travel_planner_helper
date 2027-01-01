import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import { WomenSafetyExplorer } from "@/features/women-safety/components/WomenSafetyExplorer";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Women-First Safety & Helplines | Safar Go",
  description:
    "Verified Indian emergency helplines (112, 181, 1091, 1930), Sakhi One Stop Centre notes, one-tap location sharing, and device-only trusted contacts.",
  openGraph: {
    title: "Women-First Safety & Official Helplines — Safar Go",
    description:
      "Quick-dial 112 / 181 / 1091, compose an SMS/WhatsApp emergency alert, and back up trusted contacts offline.",
    type: "website",
  },
};

export const dynamic = "force-dynamic";

interface WomenSafetyPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function WomenSafetyPage({ searchParams }: WomenSafetyPageProps) {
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
          eyebrow="Feature 02 · Safety & Health"
          title="Women-First Safety"
          description="Official helplines, One Stop Centre verification status, explicit one-time location sharing, and device-only trusted contacts."
          actions={<Badge variant="accent">Official ERSS &amp; District Helplines</Badge>}
        />

        <ErrorBoundary title="Safety reference unavailable">
          <Suspense fallback={<LoadingState label="Loading Women-First Safety..." rows={5} />}>
            <WomenSafetyExplorer evaluatedAtIso={evaluatedAtIso} />
          </Suspense>
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
