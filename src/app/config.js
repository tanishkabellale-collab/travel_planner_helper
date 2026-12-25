const env = import.meta.env;

export const config = Object.freeze({
  appName: env.VITE_APP_NAME?.trim() || 'Traveler Helper Platform',
  appEnv: env.VITE_APP_ENV?.trim() || 'development',
  apiBaseUrl: env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') || '',
  supportEmail: env.VITE_SUPPORT_EMAIL?.trim() || '',
  isApiConfigured: Boolean(env.VITE_API_BASE_URL?.trim()),
});
