import { config } from './config';

const TOKEN_KEY = 'thp_access_token';
const USER_KEY = 'thp_auth_user';
export const AUTH_CHANGE_EVENT = 'thp-auth-change';

export class AuthNotConfiguredError extends Error {
  constructor() {
    super(
      'Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
    );
    this.name = 'AuthNotConfiguredError';
  }
}

function notifyAuthChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

export function getStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY) || '';
    const rawUser = localStorage.getItem(USER_KEY);
    const user = rawUser ? JSON.parse(rawUser) : null;
    return token ? { accessToken: token, user } : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage failures.
  }
  notifyAuthChanged();
}

function storeSession(data) {
  if (!data?.access_token) return;
  try {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    if (data.user) {
      localStorage.setItem(
        USER_KEY,
        JSON.stringify({
          id: data.user.id,
          email: data.user.email,
          fullName: data.user.user_metadata?.full_name || '',
        })
      );
    }
  } catch {
    // Ignore storage failures.
  }
  notifyAuthChanged();
}

async function supabaseAuthRequest(endpoint, body, extraHeaders = {}) {
  if (!config.isSupabaseConfigured) {
    throw new AuthNotConfiguredError();
  }

  const response = await fetch(`${config.supabaseUrl}/auth/v1${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: config.supabaseAnonKey,
      ...extraHeaders,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      payload?.error_description ||
        payload?.msg ||
        payload?.message ||
        `Authentication request failed (${response.status}).`
    );
  }
  return payload;
}

export async function signInWithPassword({ email, password }) {
  const data = await supabaseAuthRequest('/token?grant_type=password', {
    email,
    password,
  });
  storeSession(data);
  return data;
}

export async function signUpWithPassword({ email, password, fullName }) {
  const data = await supabaseAuthRequest('/signup', {
    email,
    password,
    data: { full_name: fullName },
  });
  if (data?.access_token) {
    storeSession(data);
  }
  return data;
}

export async function signOut() {
  const session = getStoredSession();
  if (session?.accessToken && config.isSupabaseConfigured) {
    try {
      await supabaseAuthRequest('/logout', undefined, {
        Authorization: `Bearer ${session.accessToken}`,
      });
    } catch {
      // Clear local session regardless of remote logout network result.
    }
  }
  clearSession();
}
