/**
 * Cached exchange-rate store with expiry and offline fallback.
 * Never embeds API keys or fabricated live exchange rates.
 */

export interface CachedFxRateRow {
  code: string;
  rate_to_usd: number;
  rate_source: string;
  is_demo?: boolean;
  last_updated_at?: string | null;
}

export interface CachedFxEnvelope {
  rates: CachedFxRateRow[];
  source: string;
  fetchedAt: string;
  expiresAt: string;
}

export const FX_CACHE_STORAGE_KEY = 'safargo_fx_rates_cache_v1';
export const DEFAULT_FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function readCachedFxRates(nowMs: number = Date.now()): {
  envelope: CachedFxEnvelope | null;
  isExpired: boolean;
} {
  if (typeof localStorage === 'undefined') return { envelope: null, isExpired: true };
  try {
    const raw = localStorage.getItem(FX_CACHE_STORAGE_KEY);
    if (!raw) return { envelope: null, isExpired: true };
    const parsed = JSON.parse(raw) as Partial<CachedFxEnvelope>;
    if (!Array.isArray(parsed.rates) || typeof parsed.expiresAt !== 'string') {
      return { envelope: null, isExpired: true };
    }
    const expiresMs = Date.parse(parsed.expiresAt);
    const isExpired = Number.isNaN(expiresMs) || nowMs > expiresMs;
    return {
      envelope: {
        rates: parsed.rates,
        source: typeof parsed.source === 'string' ? parsed.source : 'cached',
        fetchedAt: typeof parsed.fetchedAt === 'string' ? parsed.fetchedAt : new Date(nowMs).toISOString(),
        expiresAt: parsed.expiresAt,
      },
      isExpired,
    };
  } catch {
    return { envelope: null, isExpired: true };
  }
}

export function writeCachedFxRates(
  rates: ReadonlyArray<CachedFxRateRow>,
  {
    source = 'supabase_currency_rates',
    ttlMs = DEFAULT_FX_CACHE_TTL_MS,
    nowMs = Date.now(),
  }: { source?: string; ttlMs?: number; nowMs?: number } = {}
): CachedFxEnvelope | null {
  if (typeof localStorage === 'undefined' || !Array.isArray(rates) || rates.length === 0) {
    return null;
  }
  const envelope: CachedFxEnvelope = {
    rates: [...rates],
    source,
    fetchedAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(nowMs + Math.max(60_000, ttlMs)).toISOString(),
  };
  try {
    localStorage.setItem(FX_CACHE_STORAGE_KEY, JSON.stringify(envelope));
    return envelope;
  } catch {
    return null;
  }
}

export function clearCachedFxRates(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(FX_CACHE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
