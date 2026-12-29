import { config } from '../../../services/config';

export class SupabaseNotConfiguredError extends Error {
  constructor(
    message = 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.local.'
  ) {
    super(message);
    this.name = 'SupabaseNotConfiguredError';
  }
}

export class SupabaseAuthRequiredError extends Error {
  constructor(
    message = 'Sign in with your Supabase account to save or access personal trips.'
  ) {
    super(message);
    this.name = 'SupabaseAuthRequiredError';
  }
}

export class CostCalculatorPersistenceError extends Error {
  constructor(
    message,
    {
      code = 'PERSISTENCE_ERROR',
      status = 0,
      pgCode = null,
      details = null,
      rollbackStatus = null,
      cause = null,
    } = {}
  ) {
    super(message);
    this.name = 'CostCalculatorPersistenceError';
    this.code = code;
    this.status = status;
    this.pgCode = pgCode;
    this.details = details;
    this.rollbackStatus = rollbackStatus;
    if (cause) this.cause = cause;
  }
}

export class ValidationError extends Error {
  constructor(message, fieldErrors = {}) {
    super(message);
    this.name = 'ValidationError';
    this.code = 'VALIDATION_ERROR';
    this.fieldErrors = fieldErrors;
  }
}

function mapPostgrestError(payload, status) {
  const pgCode = payload?.code || null;
  const rawMessage = payload?.message || payload?.error_description || payload?.msg || '';
  const details = payload?.details || payload?.hint || null;

  if (status === 401) {
    return {
      code: 'AUTH_EXPIRED',
      message: 'Your session has expired or is invalid. Please sign in again.',
    };
  }

  if (status === 403 || pgCode === '42501') {
    return {
      code: 'RLS_FORBIDDEN',
      message:
        'Access denied by Row Level Security. You can only access or modify your own trip records.',
    };
  }

  if (pgCode === '23505') {
    return {
      code: 'UNIQUE_CONFLICT',
      message: rawMessage || 'A duplicate record already exists.',
    };
  }

  if (pgCode === '23503') {
    return {
      code: 'FOREIGN_KEY_VIOLATION',
      message:
        rawMessage || 'Referenced trip or currency code does not exist.',
    };
  }

  if (pgCode === '23514' || pgCode === 'P0001') {
    return {
      code: 'CONSTRAINT_VIOLATION',
      message: rawMessage || 'Input violates database validation or date-window rules.',
    };
  }

  if (pgCode === 'PGRST116') {
    return {
      code: 'NOT_FOUND',
      message: 'The requested record was not found or is not accessible.',
    };
  }

  return {
    code: 'DATABASE_ERROR',
    message: rawMessage || `Database request failed with status ${status}.`,
  };
}

/**
 * Builds an encoded PostgREST query string from ordered `[key, value]` or object entries.
 */
export function buildQueryString(params = {}) {
  const search = new URLSearchParams();
  const entries = Array.isArray(params) ? params : Object.entries(params);
  for (const [key, value] of entries) {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, String(value));
    }
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
}

/**
 * Low-level Supabase PostgREST HTTP client.
 * Never reads or sends any service-role key; uses `VITE_SUPABASE_ANON_KEY`
 * plus the authenticated user's JWT Bearer token for protected tables.
 */
export async function supabaseRestRequest(
  table,
  {
    method = 'GET',
    query = {},
    body = undefined,
    session = null,
    requireAuth = true,
    prefer = [],
    signal = undefined,
    runtimeConfig = config,
  } = {}
) {
  if (!runtimeConfig?.isSupabaseConfigured) {
    throw new SupabaseNotConfiguredError();
  }

  const accessToken = session?.accessToken || '';
  const userId = session?.user?.id || '';

  if (requireAuth && (!accessToken || !userId)) {
    throw new SupabaseAuthRequiredError();
  }

  const baseUrl = runtimeConfig.supabaseUrl.replace(/\/+$/, '');
  const queryString = buildQueryString(query);
  const url = `${baseUrl}/rest/v1/${encodeURIComponent(table)}${queryString}`;

  const headers = {
    apikey: runtimeConfig.supabaseAnonKey,
    Authorization: `Bearer ${accessToken || runtimeConfig.supabaseAnonKey}`,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const preferValues = Array.isArray(prefer) ? prefer.filter(Boolean) : [prefer].filter(Boolean);
  if (preferValues.length > 0) {
    headers.Prefer = preferValues.join(',');
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new CostCalculatorPersistenceError(
      'Unable to reach Supabase. Check your network connection and project URL.',
      { code: 'NETWORK_ERROR', status: 0, cause: err }
    );
  }

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json') || contentType.includes('application/vnd.pgrst')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const mapped = mapPostgrestError(payload, response.status);
    throw new CostCalculatorPersistenceError(mapped.message, {
      code: mapped.code,
      status: response.status,
      pgCode: payload?.code || null,
      details: payload?.details || payload?.hint || null,
    });
  }

  return payload;
}
