import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { TravelKitClient } from "@/features/shared-dhruv/components/TravelKitClient";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Printable Offline Travel Kit | Safar Go",
  description:
    "One printable A4/PDF packet combining verified emergency helplines, cached FX & DCC rules, visa checklists, DGCA rights, and insurance grievance lines.",
  openGraph: {
    title: "Safar Go Pocket Travel Kit (Print & Offline)",
    description:
      "Your emergency numbers, visa checklist, FX rates, flight rights, and insurance hotline on one printable sheet.",
    type: "website",
  },
};

export const dynamic = "force-dynamic";

interface TravelKitPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TravelKitPage({ searchParams }: TravelKitPageProps) {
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
          eyebrow="Pocket Reference · #2, #12, #14, #15, #17"
          title="Printable Offline Travel Kit"
          description="One clean sheet to print, save as PDF, or reference when network coverage drops. Data stays strictly on your device."
          actions={<Badge variant="accent">Print &amp; Offline Snapshot</Badge>}
        />
        <ErrorBoundary title="Travel Kit unavailable">
          <TravelKitClient />
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
