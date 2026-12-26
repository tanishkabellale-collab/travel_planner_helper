"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { getStateTheme, type StateThemeConfig, type StateThemeId } from "@/themes";

interface ThemeContextValue {
  themeId: StateThemeId;
  theme: StateThemeConfig;
  setThemeId: (id: StateThemeId) => void;
  animationsEnabled: boolean;
  setAnimationsEnabled: (enabled: boolean) => void;
  reducedMotion: boolean;
  tabHidden: boolean;
  shouldAnimate: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_THEME_KEY = "travelerly_theme";
const STORAGE_ANIM_KEY = "travelerly_animations";

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function subscribeVisibility(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}

function getVisibilitySnapshot() {
  return document.hidden;
}

export function TravelerlyThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [themeId, setThemeIdState] = useState<StateThemeId>("maharashtra");
  const [animationsEnabled, setAnimationsEnabledState] = useState(true);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const tabHidden = useSyncExternalStore(
    subscribeVisibility,
    getVisibilitySnapshot,
    () => false
  );

  // Hydrate saved user preferences cleanly on client mount without sync setState
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
        if (savedTheme) {
          const resolved = getStateTheme(savedTheme);
          if (resolved.id !== "default") {
            setThemeIdState(resolved.id);
          }
        }
        if (localStorage.getItem(STORAGE_ANIM_KEY) === "off") {
          setAnimationsEnabledState(false);
        }
      } catch {
        // Ignore storage errors in restricted browsing modes.
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const theme = getStateTheme(themeId);
  const shouldAnimate = animationsEnabled && !reducedMotion && !tabHidden;

  useEffect(() => {
    const root = document.documentElement;
    for (const [k, v] of Object.entries(theme.cssVars)) {
      root.style.setProperty(k, v);
    }
    root.dataset.theme = theme.id;
    root.dataset.animations = shouldAnimate ? "on" : "off";
  }, [theme, shouldAnimate]);

  function setThemeId(id: StateThemeId) {
    setThemeIdState(id);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, id);
    } catch {
      // Ignore storage errors
    }
  }

  function setAnimationsEnabled(enabled: boolean) {
    setAnimationsEnabledState(enabled);
    try {
      localStorage.setItem(STORAGE_ANIM_KEY, enabled ? "on" : "off");
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        theme,
        setThemeId,
        animationsEnabled,
        setAnimationsEnabled,
        reducedMotion,
        tabHidden,
        shouldAnimate,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTravelerlyTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      themeId: "default",
      theme: getStateTheme("default"),
      setThemeId: () => undefined,
      animationsEnabled: false,
      setAnimationsEnabled: () => undefined,
      reducedMotion: true,
      tabHidden: false,
      shouldAnimate: false,
    };
  }
  return ctx;
}
