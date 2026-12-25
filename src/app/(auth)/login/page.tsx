import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { BrandLogo } from "@/components/ui/BrandLogo";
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
          <Link href="/" className="flex min-w-0 items-center">
            <BrandLogo size="md" />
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
