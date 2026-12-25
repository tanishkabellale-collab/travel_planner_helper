"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { mapAuthErrorMessage, sanitizeRedirectPath } from "@/lib/auth";
import { getPublicEnv } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthFormProps {
  mode: "login" | "signup";
  nextPath: string;
  initialNotice?: string | null;
  isConfigured: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export function AuthForm({ mode, nextPath, initialNotice, isConfigured }: AuthFormProps) {
  const router = useRouter();
  const safeNext = sanitizeRedirectPath(nextPath, "/");

  const emailId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(initialNotice ?? null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignup = mode === "signup";
  const alternateHref = isSignup
    ? `/login${safeNext !== "/" ? `?next=${encodeURIComponent(safeNext)}` : ""}`
    : `/signup${safeNext !== "/" ? `?next=${encodeURIComponent(safeNext)}` : ""}`;

  function validateInputs(): string | null {
    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      return "Please enter a valid email address.";
    }
    if (password.length < (isSignup ? MIN_PASSWORD_LENGTH : 1)) {
      return isSignup
        ? `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
        : "Please enter your password.";
    }
    if (isSignup && password !== confirmPassword) {
      return "Passwords do not match.";
    }
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setErrorMessage(null);
    setConfirmationEmail(null);

    if (!isConfigured) {
      setErrorMessage(
        "Authentication is unavailable because Supabase credentials are not configured.",
      );
      return;
    }

    const validationError = validateInputs();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage(
        "Authentication is unavailable because Supabase credentials are not configured.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedEmail = email.trim();

      if (isSignup) {
        const { siteUrl } = getPublicEnv();
        const origin = typeof window !== "undefined" ? window.location.origin : siteUrl;
        const emailRedirectTo = `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo,
          },
        });

        if (error) {
          setErrorMessage(mapAuthErrorMessage(error));
          return;
        }

        // Supabase returns empty identities when an already-confirmed user signs up again.
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setErrorMessage("An account with this email already exists. Try signing in instead.");
          return;
        }

        if (data.session) {
          router.push(safeNext);
          router.refresh();
          return;
        }

        setConfirmationEmail(normalizedEmail);
        setPassword("");
        setConfirmPassword("");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        setErrorMessage(mapAuthErrorMessage(error));
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMessage("Unable to reach the authentication service. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border-subtle bg-surface-elevated p-6 shadow-xs sm:p-8">
      <div className="space-y-2">
        <p className="font-mono text-xs font-medium uppercase tracking-wider text-accent">
          {isSignup ? "Create Account" : "Welcome Back"}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-navy-brand">
          {isSignup ? "Sign up for Traveler Helper" : "Sign in to Traveler Helper"}
        </h1>
        <p className="text-sm leading-relaxed text-text-muted">
          {isSignup
            ? "Create an account with your email and password to sync your travel workspace."
            : "Use your registered email and password to access your session."}
        </p>
      </div>

      {!isConfigured ? (
        <div
          role="status"
          className="mt-6 rounded-xl border border-border-subtle bg-surface p-4 text-sm text-text-muted"
        >
          Supabase credentials are not configured in this environment. Set{" "}
          <code className="font-mono text-xs text-text-primary">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="font-mono text-xs text-text-primary">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          in <code className="font-mono text-xs text-text-primary">.env.local</code> to enable
          authentication.
        </div>
      ) : null}

      {confirmationEmail ? (
        <div
          role="status"
          className="mt-6 space-y-2 rounded-xl border border-border-subtle bg-accent-soft p-4"
        >
          <h2 className="text-sm font-semibold text-navy-brand">Confirm your email address</h2>
          <p className="text-sm leading-relaxed text-text-primary">
            We sent a verification link to{" "}
            <span className="font-medium break-all">{confirmationEmail}</span>. Open that link to
            verify your account, then return here to sign in.
          </p>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-border-subtle bg-surface p-4 text-sm font-medium text-navy-brand"
        >
          {errorMessage}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div className="space-y-2">
          <label htmlFor={emailId} className="block text-sm font-medium text-text-primary">
            Email address
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={!isConfigured || isSubmitting}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="traveler@example.com"
            className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/70 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor={passwordId} className="block text-sm font-medium text-text-primary">
            Password
          </label>
          <input
            id={passwordId}
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            disabled={!isConfigured || isSubmitting}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={isSignup ? "Minimum 8 characters" : "Enter your password"}
            className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/70 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        {isSignup ? (
          <div className="space-y-2">
            <label
              htmlFor={confirmPasswordId}
              className="block text-sm font-medium text-text-primary"
            >
              Confirm password
            </label>
            <input
              id={confirmPasswordId}
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              disabled={!isConfigured || isSubmitting}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted/70 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        ) : null}

        <button
          type="submit"
          disabled={!isConfigured || isSubmitting}
          aria-busy={isSubmitting}
          className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? isSignup
              ? "Creating account..."
              : "Signing in..."
            : isSignup
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <div className="mt-6 flex flex-col gap-2 border-t border-border-subtle pt-4 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>
          {isSignup ? "Already have an account?" : "Need an account?"}{" "}
          <Link href={alternateHref} className="font-medium text-accent hover:underline">
            {isSignup ? "Sign in" : "Sign up"}
          </Link>
        </span>

        <Link href="/" className="font-medium text-text-primary hover:underline">
          Return to overview
        </Link>
      </div>
    </div>
  );
}
