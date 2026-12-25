import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getAuthNoticeFromCode, sanitizeRedirectPath } from "@/lib/auth";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const safeNext = sanitizeRedirectPath(params.next, "/");
  const { isConfigured, user, sessionExpired } = await getCurrentUser();

  if (user) {
    redirect(safeNext);
  }

  const notice =
    getAuthNoticeFromCode(params.error) ??
    (sessionExpired ? getAuthNoticeFromCode("session_expired") : null);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border-subtle bg-surface-elevated">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-brand font-mono text-xs font-semibold text-white"
            >
              TH
            </span>
            <span className="truncate text-base font-semibold tracking-tight text-navy-brand">
              Traveler Helper Platform
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <AuthForm
          mode="login"
          nextPath={safeNext}
          initialNotice={notice}
          isConfigured={isConfigured}
        />
      </main>
    </div>
  );
}
