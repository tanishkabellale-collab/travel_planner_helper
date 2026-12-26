import { isDemoMode } from "@/lib/db/env";
import { LoginClient } from "@/features/auth/login-client";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-[540px] px-4 py-10">
      <LoginClient isDemoMode={isDemoMode()} />
    </div>
  );
}
