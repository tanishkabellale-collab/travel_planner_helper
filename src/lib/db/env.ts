export interface SupabasePublicConfig {
  url: string;
  publicKey: string;
}

/**
 * Supports both current Supabase docs (NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
 * and legacy anon key naming (NEXT_PUBLIC_SUPABASE_ANON_KEY).
 */
export function getSupabasePublicConfig(): SupabasePublicConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publicKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !publicKey) return null;
  return { url, publicKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicConfig() !== null;
}

export function isDemoMode(): boolean {
  return !isSupabaseConfigured();
}
