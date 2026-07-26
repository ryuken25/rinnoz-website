"use client";
import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LOCALE, FALLBACK_LOCALE, HTML_LANG, isLocale, LOCALE_STORAGE_KEY, type Locale } from './config';
import { dictionaries } from './dictionaries';

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  ta: <T = string>(key: string) => T[];
};

export const I18nContext = createContext<I18nContextValue | null>(null);

function getByPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

function interpolate(template: string, params?: Record<string, string | number>) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? `{${key}}`));
}

/**
 * Lookup order: active locale → FALLBACK_LOCALE ('en') → the key itself.
 * `jp` intentionally only carries nav + hero; everything else resolves to English.
 */
function lookup(locale: Locale, key: string): unknown {
  const active = getByPath(dictionaries[locale], key);
  if (active !== undefined) return active;
  if (locale !== FALLBACK_LOCALE) return getByPath(dictionaries[FALLBACK_LOCALE], key);
  return undefined;
}

function resolveInitialLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('lang');
    if (isLocale(fromQuery)) return fromQuery;
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // ignore
  }
  return DEFAULT_LOCALE;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLocaleState(resolveInitialLocale());
    setReady(true);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      const url = new URL(window.location.href);
      url.searchParams.set('lang', next);
      // Keep the hash so switching language never drops the reader out of a section.
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = HTML_LANG[locale];
  }, [locale, ready]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const value = lookup(locale, key);
      return interpolate(typeof value === 'string' ? value : key, params);
    },
    [locale],
  );

  const ta = useCallback(
    <T = string,>(key: string): T[] => {
      const value = lookup(locale, key);
      return Array.isArray(value) ? (value as T[]) : [];
    },
    [locale],
  );

  const value = useMemo(() => ({ locale, setLocale, t, ta }), [locale, setLocale, t, ta]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
