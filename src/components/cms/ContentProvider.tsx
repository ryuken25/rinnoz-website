'use client';

import { createContext, useCallback, useContext, useMemo } from 'react';
import { I18nContext } from '@/i18n/I18nProvider';
import { defaultContent } from '@/lib/cms/content';
import type { CmsCopy, SiteContent } from '@/lib/cms/types';

/**
 * Carries the admin-editable content from the server (`page.tsx` reads it from
 * Neon) into the client components. Outside a provider, or before the CMS has
 * ever been saved, components get the bundled defaults.
 *
 * It also re-provides the i18n context so `t()`/`ta()` return the admin's
 * "Teks situs" overrides (`content.copy`) before the bundled dictionary. `jp`
 * uses the English override, since jp only translates nav and hero anyway.
 */
const Ctx = createContext<SiteContent | null>(null);
let fallback: SiteContent | null = null;

function overrideFor(copy: CmsCopy, locale: string, key: string): unknown {
  const entry = (copy as Record<string, { id?: unknown; en?: unknown } | undefined>)[key];
  if (!entry) return undefined;
  const value = locale === 'id' ? entry.id : entry.en;
  if (typeof value === 'string') return value.trim() ? value : undefined;
  if (Array.isArray(value)) return value.length ? value : undefined;
  return undefined;
}

function interpolate(template: string, params?: Record<string, string | number>) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? `{${k}}`));
}

export function ContentProvider({ content, children }: { content: SiteContent; children: React.ReactNode }) {
  const parent = useContext(I18nContext);
  const copy = content.copy;
  const locale = parent?.locale;
  const pt = parent?.t;
  const pta = parent?.ta;

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const o = locale ? overrideFor(copy, locale, key) : undefined;
      if (typeof o === 'string') return interpolate(o, params);
      return pt ? pt(key, params) : key;
    },
    [copy, locale, pt],
  );
  const ta = useCallback(
    <T = string,>(key: string): T[] => {
      const o = locale ? overrideFor(copy, locale, key) : undefined;
      if (Array.isArray(o)) return o as T[];
      return pta ? pta<T>(key) : [];
    },
    [copy, locale, pta],
  );
  const i18n = useMemo(() => (parent ? { ...parent, t, ta } : null), [parent, t, ta]);

  const inner = <Ctx.Provider value={content}>{children}</Ctx.Provider>;
  return i18n ? <I18nContext.Provider value={i18n}>{inner}</I18nContext.Provider> : inner;
}

export function useContent(): SiteContent {
  const value = useContext(Ctx);
  if (value) return value;
  fallback ??= defaultContent();
  return fallback;
}
