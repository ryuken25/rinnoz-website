'use client';

import { useCallback } from 'react';
import { idrLabel, usdLabel } from '@/lib/cms/content';
import { useContent } from './ContentProvider';

/**
 * Prices quoted inside prose (`Mulai {from}`, `mulai {bg}`) come from the CMS
 * price list, so changing a price in /admin can never leave a stale number in
 * a sentence somewhere. Returns a function that fills those tokens.
 */
export function usePriceText() {
  const { pricing } = useContent();
  const all = [...pricing.Chibi, ...pricing.Anime];
  const min = all.reduce((a, b) => (b.usd < a.usd ? b : a), all[0]);
  const bg = pricing.complexBackground;
  const vars: Record<string, string> = {
    from: `${usdLabel(min.usd)} / ${idrLabel(min.idrK)}`,
    bg: `${usdLabel(bg.usd)} / ${idrLabel(bg.idrK)}`,
    bgUsd: usdLabel(bg.usd),
  };
  const key = JSON.stringify(vars);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback((s: string) => s.replace(/\{(from|bg|bgUsd)\}/g, (_, k: string) => vars[k]), [key]);
}
