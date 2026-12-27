"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  parseSupportedState,
  SAFAR_STATE_COOKIE_MAX_AGE,
  SAFAR_STATE_COOKIE_NAME,
  SAFAR_STATE_STORAGE_KEY,
  STATE_THEMES,
  type StateThemeConfig,
  type SupportedStateId,
} from "@/lib/state-theme";

interface StateContextValue {
  /** Explicitly selected state, or null when the user has not chosen a destination yet. */
  selectedState: SupportedStateId | null;
  /** Matching theme configuration when a state is selected, otherwise null. */
  stateConfig: StateThemeConfig | null;
  /** Validates and persists the selected state across navigation, refresh, and auth redirects. */
  setSelectedState: (nextState: SupportedStateId) => void;
  /** Clears the persisted state back to neutral (no state selected). */
  clearSelectedState: () => void;
}

const StateContext = createContext<StateContextValue | null>(null);

function writeStateCookie(state: SupportedStateId | null) {
  if (typeof document === "undefined") return;
  if (state) {
    document.cookie = `${SAFAR_STATE_COOKIE_NAME}=${encodeURIComponent(state)}; path=/; max-age=${SAFAR_STATE_COOKIE_MAX_AGE}; SameSite=Lax`;
  } else {
    document.cookie = `${SAFAR_STATE_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  }
}

function writeStateStorage(state: SupportedStateId | null) {
  if (typeof window === "undefined") return;
  try {
    if (state) {
      window.localStorage.setItem(SAFAR_STATE_STORAGE_KEY, state);
    } else {
      window.localStorage.removeItem(SAFAR_STATE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-browsing access errors.
  }
}

function applyDocumentState(state: SupportedStateId | null) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.state = state ?? "india";
}

interface StateProviderProps {
  initialState: SupportedStateId | null;
  children: ReactNode;
}

export function StateProvider({ initialState, children }: StateProviderProps) {
  const [selectedState, setSelectedStateInternal] = useState<SupportedStateId | null>(initialState);

  // Sync valid localStorage fallback only if SSR cookie was missing (never overrides valid cookie).
  useEffect(() => {
    if (initialState !== null) {
      writeStateStorage(initialState);
      applyDocumentState(initialState);
      return;
    }
    try {
      const stored = parseSupportedState(window.localStorage.getItem(SAFAR_STATE_STORAGE_KEY));
      if (stored) {
        setSelectedStateInternal(stored);
        writeStateCookie(stored);
        applyDocumentState(stored);
      } else {
        // Purge any invalid/outdated stored value safely.
        window.localStorage.removeItem(SAFAR_STATE_STORAGE_KEY);
        applyDocumentState(null);
      }
    } catch {
      applyDocumentState(null);
    }
  }, [initialState]);

  const setSelectedState = useCallback((nextState: SupportedStateId) => {
    const validated = parseSupportedState(nextState);
    if (!validated) return;
    setSelectedStateInternal(validated);
    writeStateCookie(validated);
    writeStateStorage(validated);
    applyDocumentState(validated);
  }, []);

  const clearSelectedState = useCallback(() => {
    setSelectedStateInternal(null);
    writeStateCookie(null);
    writeStateStorage(null);
    applyDocumentState(null);
  }, []);

  const stateConfig = useMemo(
    () => (selectedState ? (STATE_THEMES.find((s) => s.id === selectedState) ?? null) : null),
    [selectedState],
  );

  const value = useMemo<StateContextValue>(
    () => ({
      selectedState,
      stateConfig,
      setSelectedState,
      clearSelectedState,
    }),
    [selectedState, stateConfig, setSelectedState, clearSelectedState],
  );

  return <StateContext.Provider value={value}>{children}</StateContext.Provider>;
}

export function useSafarState(): StateContextValue {
  const context = useContext(StateContext);
  if (!context) {
    throw new Error("useSafarState must be used within a StateProvider.");
  }
  return context;
}
