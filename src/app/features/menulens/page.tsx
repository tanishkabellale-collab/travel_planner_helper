import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/StateViews";
import { MenuLensExplorer } from "@/features/menulens/components/MenuLensExplorer";
import { getMenuLensDataSource } from "@/features/menulens/lib/menulens-repository";
import type { MenuLensCatalogData } from "@/features/menulens/types";
import { getServerEnv } from "@/lib/env";
import { getSafeClientErrorMessage } from "@/lib/errors";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MenuLensPage() {
  const serverEnv = getServerEnv();

  const [{ isConfigured, user }, catalogOutcome] = await Promise.all([
    getCurrentUser(),
    getMenuLensDataSource()
      .getCatalog()
      .then((value) => ({ ok: true as const, value }))
      .catch((err: unknown) => ({ ok: false as const, error: err })),
  ]);

  const initialCatalog: MenuLensCatalogData | null = catalogOutcome.ok
    ? catalogOutcome.value
    : null;
  const initialError = catalogOutcome.ok ? null : getSafeClientErrorMessage(catalogOutcome.error);

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow="Feature #5 · MenuLens"
          title="Menu Lens & Ingredient Cues"
          description="Browse official tourism and FSSAI food-safety portals alongside a separate simulator with fictional restaurant menus, OCR review, and trilingual staff-question cards. Restaurant menus and allergens are not officially verified."
          actions={
            <Badge variant="amber">Official Sources · Demo Menus · Not Food-Safety Certified</Badge>
          }
        />

        <Suspense fallback={<LoadingState label="Loading Menu Lens workspace" rows={5} />}>
          <MenuLensExplorer
            initialCatalog={initialCatalog}
            initialError={initialError}
            isVisionConfigured={serverEnv.hasMenulensVisionKey}
            isTranslateConfigured={serverEnv.hasMenulensTranslateKey}
          />
        </Suspense>
      </PageContainer>
    </AppShell>
  );
}
