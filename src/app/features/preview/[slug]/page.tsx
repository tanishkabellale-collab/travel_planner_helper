import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  getCatalogFeaturesByCategory,
  getPreviewFeatureBySlug,
  NAV_CATEGORIES,
} from "@/lib/navigation";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface FeaturePreviewPageProps {
  params: Promise<{ slug: string }>;
}

export default async function FeaturePreviewPage({ params }: FeaturePreviewPageProps) {
  const { slug } = await params;
  if (slug === "flight-assist") {
    redirect("/features/flight-assist");
  }
  if (slug === "visa-entry") {
    redirect("/features/visa-checker");
  }
  if (slug === "currency-helper") {
    redirect("/features/currency-helper");
  }
  if (slug === "women-safety") {
    redirect("/features/women-safety");
  }
  if (slug === "travel-insurance") {
    redirect("/features/travel-insurance");
  }
  if (slug === "true-cost") {
    redirect("/features/true-cost");
  }
  if (slug === "fair-price") {
    redirect("/features/fair-price");
  }
  if (slug === "trip-planner") {
    redirect("/features/trip-planner");
  }
  if (slug === "help-now") {
    redirect("/features/help-now");
  }
  const feature = getPreviewFeatureBySlug(slug);
  if (!feature) {
    notFound();
  }

  const [{ isConfigured, user }] = await Promise.all([getCurrentUser()]);
  const relatedCategory = NAV_CATEGORIES.find((cat) => feature.categories.includes(cat.id));
  const categorySiblings = relatedCategory
    ? getCatalogFeaturesByCategory(relatedCategory.id).filter((item) => item.id !== feature.id)
    : [];

  return (
    <AppShell userEmail={user?.email ?? null} isAuthConfigured={isConfigured}>
      <PageContainer className="space-y-6">
        <PageHeader
          eyebrow={`Feature #${feature.number} · Planned Module Preview`}
          title={feature.title}
          description={feature.description}
          actions={<Badge variant="muted">Coming Soon</Badge>}
        />

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="amber">Coming Soon · Not Yet Implemented</Badge>
              <Badge variant="navy">Target Trust Tier: {feature.expectedProvenance}</Badge>
            </div>
            <CardTitle className="mt-2">Honest Scope Notice</CardTitle>
            <CardDescription>
              This feature is part of the 20-module Safar Go roadmap and is not backed by live data
              yet. No placeholder directories, fees, permits, or safety scores are fabricated here.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {relatedCategory ? (
              <p className="text-sm text-[#625D55]">
                Grouped under{" "}
                <strong className="text-[#18211D]">
                  {relatedCategory.emoji} {relatedCategory.label}
                </strong>{" "}
                ({relatedCategory.shortDescription}).
              </p>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <LinkButton href="/#what-do-you-need" variant="primary" size="md">
                Explore All Categories
              </LinkButton>
              <LinkButton href="/features/localpicks" variant="outline" size="md">
                Open Live LocalPicks Demo
              </LinkButton>
            </div>
          </CardContent>
        </Card>

        {categorySiblings.length > 0 ? (
          <section aria-label="Related modules in this category" className="space-y-3">
            <h2 className="text-base font-bold text-[#18211D]">
              Related in {relatedCategory?.label}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categorySiblings.map((item) => (
                <Card key={item.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#5F5A52]">
                        Feature #{item.number}
                      </span>
                      <Badge variant={item.isAvailable ? "success" : "muted"}>
                        {item.isAvailable ? "Available" : "Coming Soon"}
                      </Badge>
                    </div>
                    <CardTitle className="mt-1">{item.title}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <LinkButton
                      href={item.href}
                      variant={item.isAvailable ? "primary" : "outline"}
                      size="sm"
                    >
                      {item.isAvailable ? "Open live feature" : "View preview"}
                    </LinkButton>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ) : null}
      </PageContainer>
    </AppShell>
  );
}
