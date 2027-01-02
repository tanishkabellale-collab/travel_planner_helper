/**
 * Secure Supabase Edge Function proxy for live exchange rates.
 *
 * Security rules:
 *   - FX_API_URL and FX_API_KEY live strictly in Supabase Edge Function secrets.
 *   - Never embed API keys in frontend code.
 *   - Never fabricate exchange rates when the provider is unconfigured or fails.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};

const ALLOWED_CODES = new Set([
  'INR', 'USD', 'EUR', 'GBP', 'JPY', 'AED', 'SGD', 'THB', 'AUD', 'CAD',
  'CHF', 'MYR', 'IDR', 'NPR', 'LKR', 'CNY', 'KRW', 'VND', 'BDT', 'SAR',
]);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response(
      JSON.stringify({ ok: false, error: 'METHOD_NOT_ALLOWED', message: 'Use GET or POST.' }),
      { status: 405, headers: CORS_HEADERS }
    );
  }

  const apiUrl = Deno.env.get('FX_API_URL');
  const apiKey = Deno.env.get('FX_API_KEY');
  if (!apiUrl) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'FX_PROVIDER_UNCONFIGURED',
        message:
          'Live exchange-rate provider is not configured. Set FX_API_URL (and FX_API_KEY if required) in Supabase Edge Function secrets.',
      }),
      { status: 503, headers: CORS_HEADERS }
    );
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const upstream = await fetch(apiUrl, { method: 'GET', headers, signal: controller.signal });
    clearTimeout(timer);

    if (!upstream.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'FX_UPSTREAM_ERROR',
          status: upstream.status,
          message: `Exchange-rate provider returned HTTP ${upstream.status}.`,
        }),
        { status: 502, headers: CORS_HEADERS }
      );
    }

    const data = await upstream.json();
    const rawRates: Record<string, unknown> = data?.rates || data?.conversion_rates || {};
    const fetchedAt = new Date().toISOString();

    const normalized = Object.entries(rawRates)
      .filter(([code, val]) => ALLOWED_CODES.has(code.toUpperCase()) && Number(val) > 0)
      .map(([code, val]) => ({
        code: code.toUpperCase(),
        // Normalize to USD-equivalent multiplier expected by currencies.js
        rate_to_usd: 1 / Number(val),
        rate_source: 'live_fx_proxy',
        is_demo: false,
        last_updated_at: fetchedAt,
      }));

    if (normalized.length === 0) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'FX_EMPTY_RESPONSE',
          message: 'Upstream FX response contained no supported currency rates.',
        }),
        { status: 502, headers: CORS_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        source: data?.provider || 'configured_fx_provider',
        fetched_at: fetchedAt,
        rates: normalized,
      }),
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return new Response(
      JSON.stringify({
        ok: false,
        error: isAbort ? 'FX_TIMEOUT' : 'FX_FETCH_FAILED',
        message: isAbort
          ? 'Exchange-rate provider request timed out.'
          : 'Failed to retrieve live exchange rates.',
      }),
      { status: 504, headers: CORS_HEADERS }
    );
  }
});
