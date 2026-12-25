import { config } from './config';

export class ApiNotConfiguredError extends Error {
  constructor(
    message = 'Backend API is not configured. Set VITE_API_BASE_URL in your environment.'
  ) {
    super(message);
    this.name = 'ApiNotConfiguredError';
  }
}

export class ApiRequestError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.details = details;
  }
}

function extractApiErrorMessage(payload, status) {
  if (payload?.error?.message) {
    const details = payload.error.details;
    const detailText =
      Array.isArray(details) && details.length > 0
        ? ` (${details.map((d) => d.message).join(' ')})`
        : '';
    return {
      message: `${payload.error.message}${detailText}`,
      details: details || null,
    };
  }

  // FastAPI HTTPException & Pydantic validation format (`detail`)
  if (typeof payload?.detail === 'string') {
    return { message: payload.detail, details: null };
  }

  if (Array.isArray(payload?.detail) && payload.detail.length > 0) {
    const joined = payload.detail
      .map((item) => item?.msg || item?.message || '')
      .filter(Boolean)
      .join(' ');
    return {
      message: joined || `Validation failed (status ${status}).`,
      details: payload.detail,
    };
  }

  return {
    message: `Request failed with status ${status}.`,
    details: null,
  };
}

/**
 * Shared HTTP client boundary used by every module.
 * Surfaces FastAPI and custom error payloads cleanly and throws
 * ApiNotConfiguredError when no API URL is configured.
 */
export async function apiRequest(path, options = {}) {
  if (!config.isApiConfigured) {
    throw new ApiNotConfiguredError();
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${config.apiBaseUrl}${normalizedPath}`;
  let response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new ApiRequestError(
      'Unable to reach the backend server. Check that it is running and reachable.',
      0
    );
  }

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const { message, details } = extractApiErrorMessage(payload, response.status);
    throw new ApiRequestError(message, response.status, details);
  }

  return payload;
}
