const env = import.meta.env;
const explicitApiBaseUrl = env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') || '';
const isDev = Boolean(env.DEV);

export const config = Object.freeze({
  appName: env.VITE_APP_NAME?.trim() || 'Traveler Helper Platform',
  appEnv: env.VITE_APP_ENV?.trim() || 'development',
  // In local dev, Vite proxies `/api` to the backend server automatically.
  apiBaseUrl: explicitApiBaseUrl || (isDev ? '/api' : ''),
  supportEmail: env.VITE_SUPPORT_EMAIL?.trim() || '',
  isApiConfigured: Boolean(explicitApiBaseUrl || isDev),
});
