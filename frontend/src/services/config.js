const env = import.meta.env;
const apiBaseUrl = env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') || '';
const supabaseUrl = env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '') || '';
const supabaseAnonKey =
  env.VITE_SUPABASE_ANON_KEY?.trim() ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  '';

export const config = Object.freeze({
  appName: env.VITE_APP_NAME?.trim() || 'Traveler Helper Platform',
  appEnv: env.VITE_APP_ENV?.trim() || 'development',
  apiBaseUrl,
  supabaseUrl,
  supabaseAnonKey,
  supportEmail: env.VITE_SUPPORT_EMAIL?.trim() || '',
  isApiConfigured: Boolean(apiBaseUrl),
  isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
});
