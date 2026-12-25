import { config } from './config';

const TOKEN_KEY = 'thp_access_token';
const USER_KEY = 'thp_auth_user';

export class AuthNotConfiguredError extends Error {
  constructor() {
    super(
      'Supabase Auth is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
    );
    this.name = 'AuthNotConfiguredError';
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
}

function storeSession(data) {
  if (!data?.access_token) return;
  try {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    if (data.user) {
      localStorage.setItem(
        USER_KEY,
        JSON.stringify({ id: data.user.id, email: data.user.email })
      );
    }
  } catch {
    // Ignore storage failures.
  }
}

async function supabaseAuthRequest(endpoint, body) {
  if (!config.isSupabaseConfigured) {
    throw new AuthNotConfiguredError();
  }

  const response = await fetch(`${config.supabaseUrl}/auth/v1${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: config.supabaseAnonKey,
    },
    body: JSON.stringify(body),
  });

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
