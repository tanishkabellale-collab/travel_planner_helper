import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "./env";

/**
 * SERVER-ONLY Supabase client using the secret / service role key.
 * NEVER import this file in any client component.
 */
export function createSupabaseAdminClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("supabase-admin must never be imported in browser code.");
  }
  const config = getSupabasePublicConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!config || !serviceKey) {
    throw new Error("Supabase URL or SUPABASE_SERVICE_ROLE_KEY is missing.");
  }

  return createClient(config.url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
