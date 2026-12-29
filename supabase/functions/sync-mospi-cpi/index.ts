/**
 * Supabase Edge Function: sync-mospi-cpi
 *
 * Securely authenticates against the official MoSPI e-Sankhyiki API,
 * fetches CPI index & inflation records, validates & normalizes them,
 * upserts idempotently into `public.official_cpi_indices`, and records
 * every run in `public.official_data_sync_runs`.
 *
 * Required Supabase Edge Function Secrets (never in frontend code):
 *   - SUPABASE_URL
 *   - SUPABASE_SERVICE_ROLE_KEY
 *   - MOSPI_EMAIL
 *   - MOSPI_PASSWORD
 *
 * Optional Secrets / Config:
 *   - SYNC_ADMIN_SECRET      (if set, requires matching `x-sync-secret` header)
 *   - MOSPI_API_BASE_URL     (defaults to https://api.mospi.gov.in)
 *   - MOSPI_CPI_PATH         (defaults to /api/cpi/getCPIIndex)
 */

import {
  CPI_CONFLICT_COLUMNS,
  MOSPI_DEFAULT_BASE_URL,
  MOSPI_DEFAULT_CPI_PATH,
  MOSPI_LOGIN_PATH,
  MOSPI_PORTAL_URL,
  MOSPI_SOURCE_KEY,
  extractAuthToken,
  normalizeCpiPayload,
  validateSyncParams,
  type NormalizedCpiRow,
  type SyncQueryParams,
} from './normalizer.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-sync-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const UPSERT_BATCH_SIZE = 200;

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit,
  { timeoutMs = REQUEST_TIMEOUT_MS, maxRetries = MAX_RETRIES } = {}
): Promise<Response> {
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);

      const isRetryable = response.status === 429 || response.status >= 500;
      if (!isRetryable || attempt === maxRetries) {
        return response;
      }

      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfterMs = retryAfterHeader ? Number(retryAfterHeader) * 1000 : NaN;
      const delayMs = Number.isFinite(retryAfterMs) && retryAfterMs > 0
        ? Math.min(retryAfterMs, 5_000)
        : 400 * Math.pow(2, attempt);
      await sleep(delayMs);
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt === maxRetries) {
        throw err;
      }
      await sleep(400 * Math.pow(2, attempt));
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Upstream request failed.');
}

async function loginToMospi(baseUrl: string, email: string, password: string): Promise<string> {
  const loginUrl = `${baseUrl}${MOSPI_LOGIN_PATH}`;
  const response = await fetchWithTimeoutAndRetry(loginUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`MoSPI login failed with HTTP ${response.status}.`);
  }

  const token = extractAuthToken(payload);
  if (!token) {
    throw new Error('MoSPI login succeeded without returning an authentication token.');
  }
  return token;
}

async function fetchMospiCpi(
  cpiUrl: string,
  token: string
): Promise<Response> {
  return await fetchWithTimeoutAndRetry(cpiUrl, {
    method: 'GET',
    headers: {
      Authorization: token,
      Accept: 'application/json',
    },
  });
}

async function postgrestRequest(
  supabaseUrl: string,
  serviceRoleKey: string,
  path: string,
  init: RequestInit
): Promise<Response> {
  const url = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/${path}`;
  return await fetchWithTimeoutAndRetry(
    url,
    {
      ...init,
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
    },
    { maxRetries: 1 }
  );
}

async function createSyncRun(
  supabaseUrl: string,
  serviceRoleKey: string,
  sourceUrl: string,
  metadata: Record<string, unknown>
): Promise<string | null> {
  const res = await postgrestRequest(supabaseUrl, serviceRoleKey, 'official_data_sync_runs', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      source_key: MOSPI_SOURCE_KEY,
      status: 'running',
      records_fetched: 0,
      records_upserted: 0,
      source_url: sourceUrl,
      metadata,
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to create sync run record (HTTP ${res.status}).`);
  }
  const rows = await res.json().catch(() => []);
  return Array.isArray(rows) && rows[0]?.id ? String(rows[0].id) : null;
}

async function finishSyncRun(
  supabaseUrl: string,
  serviceRoleKey: string,
  runId: string | null,
  update: {
    status: 'succeeded' | 'partial' | 'failed';
    records_fetched: number;
    records_upserted: number;
    error_message: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  if (!runId) return;
  await postgrestRequest(
    supabaseUrl,
    serviceRoleKey,
    `official_data_sync_runs?id=eq.${encodeURIComponent(runId)}`,
    {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        ...update,
        finished_at: new Date().toISOString(),
      }),
    }
  ).catch(() => {
    // Preserve primary error reporting; never leak secrets here.
  });
}

async function upsertCpiRows(
  supabaseUrl: string,
  serviceRoleKey: string,
  rows: NormalizedCpiRow[]
): Promise<number> {
  let upserted = 0;

  for (let i = 0; i < rows.length; i += UPSERT_BATCH_SIZE) {
    const batch = rows.slice(i, i + UPSERT_BATCH_SIZE);
    const res = await postgrestRequest(
      supabaseUrl,
      serviceRoleKey,
      `official_cpi_indices?on_conflict=${encodeURIComponent(CPI_CONFLICT_COLUMNS)}`,
      {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(batch),
      }
    );

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(
        `Database upsert failed on batch ${Math.floor(i / UPSERT_BATCH_SIZE) + 1} (HTTP ${res.status}): ${errBody.slice(0, 200)}`
      );
    }

    upserted += batch.length;
  }

  return upserted;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed. Use POST.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const mospiEmail = Deno.env.get('MOSPI_EMAIL') || '';
  const mospiPassword = Deno.env.get('MOSPI_PASSWORD') || '';
  const adminSecret = Deno.env.get('SYNC_ADMIN_SECRET') || '';
  const mospiBaseUrl = (Deno.env.get('MOSPI_API_BASE_URL') || MOSPI_DEFAULT_BASE_URL).replace(/\/+$/, '');
  const mospiCpiPath = Deno.env.get('MOSPI_CPI_PATH') || MOSPI_DEFAULT_CPI_PATH;

  if (adminSecret) {
    const provided = req.headers.get('x-sync-secret') || '';
    if (provided !== adminSecret) {
      return jsonResponse({ ok: false, error: 'Unauthorized sync trigger.' }, 401);
    }
  }

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { ok: false, error: 'Missing Supabase server configuration (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).' },
      500
    );
  }

  if (!mospiEmail || !mospiPassword) {
    return jsonResponse(
      {
        ok: false,
        error: 'MoSPI API credentials are not configured. Set MOSPI_EMAIL and MOSPI_PASSWORD as Supabase Edge Function secrets.',
      },
      503
    );
  }

  let rawBody: SyncQueryParams = {};
  try {
    const text = await req.text();
    rawBody = text ? (JSON.parse(text) as SyncQueryParams) : {};
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON request body.' }, 400);
  }

  const validation = validateSyncParams(rawBody);
  if (!validation.ok) {
    return jsonResponse({ ok: false, error: 'Invalid sync parameters.', details: validation.errors }, 400);
  }

  const queryString = new URLSearchParams(validation.params).toString();
  const cpiUrl = `${mospiBaseUrl}${mospiCpiPath}?${queryString}`;
  let runId: string | null = null;

  try {
    runId = await createSyncRun(supabaseUrl, serviceRoleKey, cpiUrl, {
      series: validation.series,
      base_year: validation.baseYear,
      filters: validation.params,
    });

    // 1. Authenticate (obtain ~15-minute Bearer token)
    let token = await loginToMospi(mospiBaseUrl, mospiEmail, mospiPassword);

    // 2. Fetch CPI records (re-authenticate once if token is rejected with 401)
    let cpiRes = await fetchMospiCpi(cpiUrl, token);
    if (cpiRes.status === 401) {
      token = await loginToMospi(mospiBaseUrl, mospiEmail, mospiPassword);
      cpiRes = await fetchMospiCpi(cpiUrl, token);
    }

    if (!cpiRes.ok) {
      throw new Error(`MoSPI CPI request failed with HTTP ${cpiRes.status}.`);
    }

    let cpiPayload: unknown;
    try {
      cpiPayload = await cpiRes.json();
    } catch {
      throw new Error('MoSPI CPI endpoint returned invalid JSON.');
    }

    // 3. Validate & normalize upstream dataset
    const normalized = normalizeCpiPayload(cpiPayload, {
      series: validation.series,
      expectedBaseYear: validation.baseYear,
      sourceUrl: MOSPI_PORTAL_URL,
      fetchedAt: new Date().toISOString(),
    });

    if (!normalized.ok) {
      await finishSyncRun(supabaseUrl, serviceRoleKey, runId, {
        status: 'failed',
        records_fetched: normalized.recordsFetched,
        records_upserted: 0,
        error_message: normalized.error || 'Validation failed.',
        metadata: {
          skipped_count: normalized.skippedCount,
          rejection_samples: normalized.rejectionSamples,
        },
      });
      return jsonResponse(
        {
          ok: false,
          run_id: runId,
          error: normalized.error,
          records_fetched: normalized.recordsFetched,
          records_upserted: 0,
          skipped_count: normalized.skippedCount,
        },
        502
      );
    }

    // 4. Upsert idempotently (never reports success if DB write fails)
    const upsertedCount = await upsertCpiRows(supabaseUrl, serviceRoleKey, normalized.rows);
    const finalStatus: 'succeeded' | 'partial' =
      normalized.skippedCount > 0 ? 'partial' : 'succeeded';

    await finishSyncRun(supabaseUrl, serviceRoleKey, runId, {
      status: finalStatus,
      records_fetched: normalized.recordsFetched,
      records_upserted: upsertedCount,
      error_message:
        normalized.skippedCount > 0
          ? `${normalized.skippedCount} upstream row(s) skipped during validation.`
          : null,
      metadata: {
        skipped_count: normalized.skippedCount,
        deduplicated_count: normalized.deduplicatedCount,
        rejection_samples: normalized.rejectionSamples,
      },
    });

    return jsonResponse({
      ok: true,
      run_id: runId,
      status: finalStatus,
      source: MOSPI_SOURCE_KEY,
      records_fetched: normalized.recordsFetched,
      records_upserted: upsertedCount,
      skipped_count: normalized.skippedCount,
      deduplicated_count: normalized.deduplicatedCount,
    });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const message = isAbort
      ? 'MoSPI API request timed out.'
      : err instanceof Error
        ? err.message
        : 'Unexpected synchronization error.';

    await finishSyncRun(supabaseUrl, serviceRoleKey, runId, {
      status: 'failed',
      records_fetched: 0,
      records_upserted: 0,
      error_message: message,
    });

    return jsonResponse(
      { ok: false, run_id: runId, error: message },
      isAbort ? 504 : 500
    );
  }
});
