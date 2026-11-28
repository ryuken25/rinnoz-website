'use client';

import { createContext, useContext } from 'react';
import { defaultContent, type SiteContent } from '@/lib/cms/types';

/**
 * Carries the admin-editable content from the server (`page.tsx` reads it from
 * Neon) into the client components. Outside a provider, or before the CMS has
 * ever been saved, components get the bundled defaults.
 */
const Ctx = createContext<SiteContent | null>(null);
let fallback: SiteContent | null = null;

export function ContentProvider({ content, children }: { content: SiteContent; children: React.ReactNode }) {
  return <Ctx.Provider value={content}>{children}</Ctx.Provider>;
}

export function useContent(): SiteContent {
  const value = useContext(Ctx);
  if (value) return value;
  fallback ??= defaultContent();
  return fallback;
}
