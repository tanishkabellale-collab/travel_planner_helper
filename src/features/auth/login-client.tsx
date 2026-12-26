"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, CheckCircle2, AlertTriangle, Shield } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/db/supabase-browser";
import { Button } from "@/components/ui/button";

export function LoginClient({ isDemoMode }: { isDemoMode: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"magic" | "signin" | "signup">("magic");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isDemoMode) {
    return (
      <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 sm:p-8 space-y-4">
        <h1 className="font-heading text-[32px] font-bold text-[var(--maroon)]">
          Sign in (Demo Mode active)
        </h1>
        <p className="text-[16px] text-[var(--ink)]">
          Supabase keys are not configured in <code>.env.local</code>, so
          Travelerly is running in <strong>Demo Mode</strong> with seeded Pune
          data and local in-memory changes.
        </p>
        <p className="text-[15px] text-[var(--ink-muted)]">
          You can already explore places, submit reports, and test admin approval
          on <code>localhost</code>. Follow the numbered setup guide in{" "}
          <code>README.md</code> to turn on real email sign-in with Supabase.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button asChild variant="primary">
            <Link href="/explore">Explore Pune</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin">Open Admin Queue</Link>
          </Button>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);

    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Supabase client is not configured.");
        return;
      }

      if (mode === "magic") {
        const { error: err } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/explore`,
          },
        });
        if (err) {
          setError(err.message);
          return;
        }
        setMessage("Check your inbox for your sign-in link.");
      } else if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) {
          setError(err.message);
          return;
        }
        router.push("/explore");
        router.refresh();
      } else {
        const { error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/explore`,
          },
        });
        if (err) {
          setError(err.message);
          return;
        }
        setMessage("Account created. Check your email to verify your address.");
      }
    } catch {
      setError("Could not complete sign-in. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gold-ornament-border rounded-[16px] bg-[var(--card)] p-6 sm:p-8 space-y-5">
      <div>
        <h1 className="font-heading text-[32px] font-bold text-[var(--maroon)]">
          Sign in to Travelerly
        </h1>
        <p className="mt-1 text-[16px] text-[var(--ink-muted)]">
          Save places and submit fact updates for Pune. Browsing and emergency
          numbers never require an account.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode("magic")}
          className={`min-h-[44px] rounded-full border px-4 text-[14px] font-semibold cursor-pointer ${
            mode === "magic"
              ? "border-[var(--maroon)] bg-[var(--maroon)] text-[#FFF8EA]"
              : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)]"
          }`}
        >
          Email link
        </button>
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`min-h-[44px] rounded-full border px-4 text-[14px] font-semibold cursor-pointer ${
            mode === "signin"
              ? "border-[var(--maroon)] bg-[var(--maroon)] text-[#FFF8EA]"
              : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)]"
          }`}
        >
          Password
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`min-h-[44px] rounded-full border px-4 text-[14px] font-semibold cursor-pointer ${
            mode === "signup"
              ? "border-[var(--maroon)] bg-[var(--maroon)] text-[#FFF8EA]"
              : "border-[var(--border)] bg-[var(--cream)] text-[var(--ink)]"
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-[15px] font-semibold text-[var(--ink)]"
          >
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
          />
        </div>

        {mode !== "magic" ? (
          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-[15px] font-semibold text-[var(--ink)]"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-white px-3 text-[16px]"
            />
          </div>
        ) : null}

        {message ? (
          <div className="flex items-center gap-2 rounded-[8px] border border-[#B8D7C7] bg-[var(--success-bg)] p-3 text-[14px] text-[var(--green)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : null}

        {error ? (
          <div className="flex items-center gap-2 rounded-[8px] border border-[#E5B8B4] bg-[var(--danger-bg)] p-3 text-[14px] text-[var(--danger)]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <Button type="submit" variant="primary" disabled={busy} className="w-full">
          <Mail className="h-4 w-4" aria-hidden="true" />
          {busy
            ? "Please wait…"
            : mode === "magic"
              ? "Send sign-in link"
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
        </Button>
      </form>

      <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--cream)] p-4 text-[14px] text-[var(--ink-muted)]">
        <p className="flex items-start gap-2">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[var(--green)]" aria-hidden="true" />
          <span>
            <strong className="text-[var(--ink)]">Privacy notice:</strong> We
            collect minimal account data (email and display name). We never log
            health details or precise location history. Account deletion will be
            available before public launch.
          </span>
        </p>
      </div>
    </div>
  );
}
