import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { LoadingState } from "@/components/ui/StateViews";
import { VisaCheckerExplorer } from "@/features/visa-checker/components/VisaCheckerExplorer";
import {
  getCountryOptionsForMode,
  lookupVisaChecklist,
  parseVisaQueryParams,
} from "@/features/visa-checker/lib/visa-lookup";
import type { VisaTravelMode } from "@/features/visa-checker/types";
import { resolveSupportedState } from "@/lib/state-theme";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Visa, Entry & ILP Permit Checker | Safar Go",
  description:
    "Official MEA outbound rules (122 countries), MHA India e-Visa fee schedules (172 nationalities), UK/Singapore curated guidance, and state ILP permit portals.",
  openGraph: {
    title: "Visa, Entry & Permit Checker — Safar Go",
    description:
      "Search official government visa checklists, fees, and domestic Inner Line Permits with direct source links.",
    type: "website",
  },
};

export const dynamic = "force-dynamic";

interface VisaCheckerPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function VisaCheckerPage({ searchParams }: VisaCheckerPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const rawState =
    typeof resolvedParams.state === "string"
      ? resolvedParams.state
      : Array.isArray(resolvedParams.state)
        ? resolvedParams.state[0]
        : undefined;
  const stateTheme = resolveSupportedState(rawState);

  const urlParams = new URLSearchParams();
  for (const key of ["mode", "country", "purpose"] as const) {
    const raw = resolvedParams[key];
    const val = typeof raw === "string" ? raw : Array.isArray(raw) ? raw[0] : undefined;
    if (val !== undefined) {
      urlParams.set(key, val);
    }
  }

  const { input: initialInput, hadInvalidParams: initialHadInvalidParams } =
    parseVisaQueryParams(urlParams);
  const initialResult = lookupVisaChecklist(
    initialInput.mode,
    initialInput.country,
    initialInput.purpose,
  );
  const optionsByMode: Record<VisaTravelMode, readonly string[]> = {
    outbound: getCountryOptionsForMode("outbound"),
    inbound: getCountryOptionsForMode("inbound"),
    domestic: getCountryOptionsForMode("domestic"),
  };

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
          eyebrow="Feature 14 · Plan & Entry Requirements"
          title="Visa, Entry & Permits"
          description="Check entry requirements, visa references and selected domestic permits using official-source data."
          actions={<Badge variant="accent">Official MEA, MHA &amp; ILP Sources</Badge>}
        />

        <ErrorBoundary title="Visa & Entry guide unavailable">
          <Suspense fallback={<LoadingState label="Loading Visa & Entry checker..." rows={5} />}>
            <VisaCheckerExplorer
              evaluatedAtIso={evaluatedAtIso}
              optionsByMode={optionsByMode}
              initialInput={initialInput}
              initialResult={initialResult}
              initialHadInvalidParams={initialHadInvalidParams}
            />
          </Suspense>
        </ErrorBoundary>
      </PageContainer>
    </AppShell>
  );
}
