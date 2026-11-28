"use client";
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

export type Theme = 'night' | 'light';

export const DEFAULT_THEME: Theme = 'night';
export const THEME_STORAGE_KEY = 'rinnoz-theme';
export const THEME_ATTRIBUTE = 'data-theme';

export function isTheme(value: unknown): value is Theme {
  return value === 'night' || value === 'light';
}

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  /** false until the client has resolved the stored preference */
  ready: boolean;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * The inline no-flash script in layout.tsx already resolved the preference and
 * wrote it to <html>, so read that first — it keeps React in step with what is
 * painted and avoids a second source of truth.
 */
function resolveInitialTheme(): Theme {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const fromDom = document.documentElement.getAttribute(THEME_ATTRIBUTE);
    if (isTheme(fromDom)) return fromDom;
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(saved)) return saved;
  } catch {
    // private mode / storage disabled
  }
  return DEFAULT_THEME;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Hydration-safe: SSR and first client render both use the default.
  const [theme, setThemeState] = useState<Theme>(DEFAULT_THEME);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setThemeState(resolveInitialTheme());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    if (root.getAttribute(THEME_ATTRIBUTE) === theme) return;
    // Cross-fade colours only while switching — see `[data-theme-switching]` in globals.css.
    root.setAttribute('data-theme-switching', '');
    root.setAttribute(THEME_ATTRIBUTE, theme);
    const id = window.setTimeout(() => root.removeAttribute('data-theme-switching'), 450);
    return () => {
      window.clearTimeout(id);
      root.removeAttribute('data-theme-switching');
    };
  }, [theme, ready]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: Theme = current === 'light' ? 'night' : 'light';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, ready }),
    [theme, setTheme, toggleTheme, ready],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
