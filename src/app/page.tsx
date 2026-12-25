import { SignOutButton } from "@/components/auth/SignOutButton";
import { ModuleGrid } from "@/components/dashboard/ModuleGrid";
import { AppShell } from "@/components/layout/AppShell";
import { PageContainer } from "@/components/layout/PageContainer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { isConfigured, user, sessionExpired } = await getCurrentUser();
  const userEmail = user?.email ?? null;

  return (
    <AppShell userEmail={userEmail} isAuthConfigured={isConfigured}>
      <PageContainer className="space-y-8">
        {sessionExpired ? (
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
        ) : null}

        <PageHeader
          eyebrow={user ? "Authenticated Workspace" : "Platform Overview"}
          title={user ? "Traveler Dashboard" : "Traveler Helper Platform"}
          description={
            user
              ? `Signed in as ${userEmail ?? "authenticated traveler"}. Your modular travel workspace is active and ready for upcoming feature rollouts.`
              : "A modular travel-tech foundation uniting connectivity, power access, verified care, menu guidance, and local picks."
          }
          actions={
            user ? (
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant="accent">Session Active</Badge>
                <SignOutButton />
              </div>
            ) : isConfigured ? (
              <div className="flex flex-wrap items-center gap-3">
                <LinkButton href="/login" variant="outline" size="md">
                  Sign in
                </LinkButton>
                <LinkButton href="/signup" variant="primary" size="md">
                  Create account
                </LinkButton>
              </div>
            ) : (
              <Badge variant="muted">Auth Optional</Badge>
            )
          }
        />

        <section
          aria-label="Platform status summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <Card className="p-4 sm:p-6">
            <p className="font-mono text-xs font-medium text-accent">Foundation</p>
            <p className="mt-2 text-lg font-semibold text-navy-brand">Phase 0 Ready</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              App shell, strict TypeScript, error boundaries, and design tokens active.
            </p>
          </Card>

          <Card className="p-4 sm:p-6">
            <p className="font-mono text-xs font-medium text-accent">Authentication</p>
            <p className="mt-2 text-lg font-semibold text-navy-brand">
              {user ? "Authenticated" : isConfigured ? "Guest Session" : "Unconfigured"}
            </p>
            <p className="mt-1 truncate text-xs leading-relaxed text-text-muted">
              {user
                ? (userEmail ?? "Signed in")
                : isConfigured
                  ? "Sign in to persist your traveler session."
                  : "Set Supabase env variables in .env.local."}
            </p>
          </Card>

          <Card className="p-4 sm:p-6">
            <p className="font-mono text-xs font-medium text-accent">Module Registry</p>
            <p className="mt-2 text-lg font-semibold text-navy-brand">5 Planned Modules</p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Independent feature boundaries prepared under src/features/.
            </p>
          </Card>
        </section>

        <ModuleGrid />
      </PageContainer>
    </AppShell>
  );
}
