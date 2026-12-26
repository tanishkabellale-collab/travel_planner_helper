import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AUTH_CHANGE_EVENT,
  getStoredSession,
  signOut as authSignOut,
} from '../services/supabaseAuth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getStoredSession);

  const refreshSession = useCallback(() => {
    setSession(getStoredSession());
  }, []);

  useEffect(() => {
    window.addEventListener(AUTH_CHANGE_EVENT, refreshSession);
    window.addEventListener('storage', refreshSession);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, refreshSession);
      window.removeEventListener('storage', refreshSession);
    };
  }, [refreshSession]);

  const logout = useCallback(async () => {
    await authSignOut();
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      accessToken: session?.accessToken || '',
      isAuthenticated: Boolean(session?.accessToken),
      refreshSession,
      logout,
    }),
    [session, refreshSession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      session: null,
      user: null,
      accessToken: '',
      isAuthenticated: false,
      refreshSession: () => {},
      logout: async () => {},
    };
  }
  return ctx;
}
