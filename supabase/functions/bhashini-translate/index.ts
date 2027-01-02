/**
 * Server-side Bhashini-compatible Translation Proxy (Supabase Edge Function).
 *
 * Security rules:
 *   - BHASHINI_API_URL, BHASHINI_API_KEY, and BHASHINI_USER_ID live strictly
 *     in Supabase Edge Function secrets.
 *   - Never embed API keys in frontend code.
 *   - Never fabricate translations when unconfigured or upstream fails.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};

const SUPPORTED_CODES = new Set([
  'en', 'hi', 'mr', 'bn', 'gu', 'ta', 'te', 'kn', 'ml', 'pa',
  'ja', 'fr', 'es', 'de', 'ar',
]);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ ok: false, error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' }),
      { status: 405, headers: CORS_HEADERS }
    );
  }

  const apiUrl = Deno.env.get('BHASHINI_API_URL');
  const apiKey = Deno.env.get('BHASHINI_API_KEY');
  const userId = Deno.env.get('BHASHINI_USER_ID');

  if (!apiUrl || !apiKey) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'BHASHINI_UNCONFIGURED',
        message:
          'Bhashini translation credentials are not configured. Set BHASHINI_API_URL and BHASHINI_API_KEY in Supabase Edge Function secrets.',
      }),
      { status: 503, headers: CORS_HEADERS }
    );
  }

  let body: { text?: string; source_lang?: string; target_lang?: string } = {};
  try {
    body = await req.json();
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: 'INVALID_JSON', message: 'Invalid JSON request body.' }),
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const text = String(body.text || '').trim();
  const sourceLang = String(body.source_lang || 'en').trim().toLowerCase();
  const targetLang = String(body.target_lang || '').trim().toLowerCase();

  if (!text || text.length > 1000) {
    return new Response(
      JSON.stringify({ ok: false, error: 'INVALID_TEXT', message: 'Text must be 1–1000 characters.' }),
      { status: 400, headers: CORS_HEADERS }
    );
  }
  if ((sourceLang !== 'auto' && !SUPPORTED_CODES.has(sourceLang)) || !SUPPORTED_CODES.has(targetLang)) {
    return new Response(
      JSON.stringify({ ok: false, error: 'UNSUPPORTED_LANGUAGE', message: 'Unsupported language pair.' }),
      { status: 400, headers: CORS_HEADERS }
    );
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: apiKey,
    };
    if (userId) headers.userID = userId;

    const upstream = await fetch(apiUrl, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        pipelineTasks: [
          {
            taskType: 'translation',
            config: {
              language: { sourceLanguage: sourceLang, targetLanguage: targetLang },
            },
          },
        ],
        inputData: { input: [{ source: text }] },
      }),
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'BHASHINI_UPSTREAM_ERROR',
          message: `Bhashini returned HTTP ${upstream.status}.`,
        }),
        { status: 502, headers: CORS_HEADERS }
      );
    }

    const payload = await upstream.json();
    const translated =
      payload?.pipelineResponse?.[0]?.output?.[0]?.target ||
      payload?.translated_text ||
      '';
    if (!translated) {
      return new Response(
        JSON.stringify({ ok: false, error: 'EMPTY_TRANSLATION', message: 'No translation returned.' }),
        { status: 502, headers: CORS_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        translated_text: translated,
        transliteration: null,
        detected_source_lang: sourceLang === 'auto' ? null : sourceLang,
      }),
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return new Response(
      JSON.stringify({
        ok: false,
        error: isAbort ? 'TIMEOUT' : 'FETCH_FAILED',
        message: isAbort ? 'Bhashini request timed out.' : 'Failed to reach Bhashini service.',
      }),
      { status: 504, headers: CORS_HEADERS }
    );
  }
});
