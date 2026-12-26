import { headers } from "next/headers";
import { isDemoMode } from "../db/env";
import { DEMO_ADMIN_ID, DEMO_USER_ID } from "../db/seed-data";
import { createSupabaseServerClient } from "../db/supabase-server";
import type { AuthSessionUser } from "../types";
import { isLocalHost } from "../utils";

export function isDemoAdminAllowedForEnv(
  env: { NODE_ENV?: string; VERCEL?: string; VERCEL_ENV?: string },
  hostHeader: string | null | undefined
): boolean {
  // Demo admin is strictly IMPOSSIBLE in production or hosted environments,
  // regardless of any Host or x-forwarded-host headers.
  if (
    env.NODE_ENV === "production" ||
    env.VERCEL === "1" ||
    Boolean(env.VERCEL_ENV)
  ) {
    return false;
  }
  return isLocalHost(hostHeader);
}

export async function isLocalRequest(): Promise<boolean> {
  const hdrs = await headers();
  // Never trust x-forwarded-host for privilege checks.
  return isDemoAdminAllowedForEnv(
    {
      NODE_ENV: process.env.NODE_ENV,
      VERCEL: process.env.VERCEL,
      VERCEL_ENV: process.env.VERCEL_ENV,
    },
    hdrs.get("host")
  );
}

/**
 * Returns the authenticated user for Supabase mode,
 * or a synthetic Demo user in Demo Mode (never persisted to any external service).
 */
export async function getSessionUser(): Promise<AuthSessionUser | null> {
  if (isDemoMode()) {
    const local = await isLocalRequest();
    return {
      id: local ? DEMO_ADMIN_ID : DEMO_USER_ID,
      email: local ? "local-admin@demo.travelerly" : "guest@demo.travelerly",
      name: local ? "Local Demo Reviewer" : "Demo Traveller",
      role: local ? "admin" : "user",
      isDemo: true,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    email: user.email ?? "",
    name: profile?.name || user.email?.split("@")[0] || "Traveller",
    role: (profile?.role as AuthSessionUser["role"] | undefined) ?? "user",
    isDemo: false,
  };
}

export async function canAccessAdmin(user: AuthSessionUser | null): Promise<boolean> {
  if (!user) return false;
  if (user.isDemo) {
    return isLocalRequest();
  }
  return user.role === "admin";
}
