export interface PublicEnv {
  siteUrl: string;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  isSupabaseConfigured: boolean;
  warnings: readonly string[];
}

export interface ServerEnv extends PublicEnv {
  supabaseServiceRoleKey: string | null;
  hasServiceRoleKey: boolean;
}

const DEFAULT_SITE_URL = "http://localhost:3000";

function normalizeValue(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

function validateOptionalUrl(
  raw: string | undefined,
  name: string,
  warnings: string[],
): string | null {
  const value = normalizeValue(raw);
  if (!value) {
    return null;
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      warnings.push(`${name} must use http:// or https://.`);
      return null;
    }
    return parsed.toString().replace(/\/$/, "");
  } catch {
    warnings.push(`${name} is not a valid URL.`);
    return null;
  }
}

/**
 * Validates public environment variables without throwing when optional
 * Supabase credentials are absent during Phase 0 or local setup.
 */
export function getPublicEnv(): PublicEnv {
  const warnings: string[] = [];

  const parsedSiteUrl = validateOptionalUrl(
    process.env.NEXT_PUBLIC_SITE_URL,
    "NEXT_PUBLIC_SITE_URL",
    warnings,
  );
  const siteUrl = parsedSiteUrl ?? DEFAULT_SITE_URL;

  const supabaseUrl = validateOptionalUrl(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    "NEXT_PUBLIC_SUPABASE_URL",
    warnings,
  );
  const supabaseAnonKey = normalizeValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  if (!supabaseUrl) {
    warnings.push("NEXT_PUBLIC_SUPABASE_URL is not configured yet.");
  }
  if (!supabaseAnonKey) {
    warnings.push("NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured yet.");
  }

  return {
    siteUrl,
    supabaseUrl,
    supabaseAnonKey,
    isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
    warnings,
  };
}

/**
 * Server-only environment reader. Never call from Client Components.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() cannot be called in a browser context.");
  }

  const publicEnv = getPublicEnv();
  const warnings = [...publicEnv.warnings];
  const supabaseServiceRoleKey = normalizeValue(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!supabaseServiceRoleKey) {
    warnings.push("SUPABASE_SERVICE_ROLE_KEY is not configured yet.");
  }

  return {
    ...publicEnv,
    warnings,
    supabaseServiceRoleKey,
    hasServiceRoleKey: Boolean(supabaseServiceRoleKey),
  };
}
