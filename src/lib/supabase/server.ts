import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicEnv } from "@/lib/env";

/**
 * Creates a request-scoped Supabase server client using cookies.
 * Returns null when optional Supabase credentials are not configured.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const { supabaseUrl, supabaseAnonKey, isSupabaseConfigured } = getPublicEnv();
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot set cookies during render; src/proxy.ts handles refresh.
        }
      },
    },
  });
}

export interface AuthSessionState {
  isConfigured: boolean;
  user: User | null;
  sessionExpired: boolean;
}

/**
 * Safely reads the authenticated user on the server without throwing when
 * Supabase is unconfigured or a session cookie has expired.
 */
export async function getCurrentUser(): Promise<AuthSessionState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      isConfigured: false,
      user: null,
      sessionExpired: false,
    };
  }

  const { data, error } = await supabase.auth.getUser();
  if (error) {
    const isMissingSession =
      error.name === "AuthSessionMissingError" || error.message === "Auth session missing!";
    return {
      isConfigured: true,
      user: null,
      sessionExpired: !isMissingSession,
    };
  }

  return {
    isConfigured: true,
    user: data.user ?? null,
    sessionExpired: false,
  };
}
