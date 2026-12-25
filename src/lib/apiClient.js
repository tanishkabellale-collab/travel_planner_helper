import { config } from '../app/config';

export class ApiNotConfiguredError extends Error {
  constructor(message = 'Backend API is not configured. Set VITE_API_BASE_URL in your environment.') {
    super(message);
    this.name = 'ApiNotConfiguredError';
  }
}

export class ApiRequestError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

/**
 * Shared HTTP client boundary.
 * Explicitly throws ApiNotConfiguredError when no backend URL is configured,
 * ensuring the UI never fakes network responses.
 */
export async function apiRequest(path, options = {}) {
  if (!config.isApiConfigured) {
    throw new ApiNotConfiguredError();
  }

  const url = `${config.apiBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorMessage = `Request failed with status ${response.status}.`;
    throw new ApiRequestError(errorMessage, response.status);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}
