'use client';

import { useEffect } from 'react';
import { getNavOffsetPx, scrollExtraForId } from '@/lib/scrollToSection';

/**
 * Old anchors that must keep working — shared links, bookmarks and the pre-
 * redesign section IDs. Applied on cold load *and* on every hashchange.
 */
const HASH_ALIASES: Record<string, string> = {
  termsofservice: 'terms',
  form: 'order',
  pricelist: 'pricing',
  home: 'top',
  artworks: 'gallery',
  'artworks-browse': 'gallery',
  'artworks-story-stage': 'gallery',
};

function currentHash() {
  return window.location.hash.replace(/^#/, '');
}

/**
 * Rewrites a legacy hash to its canonical ID via replaceState, so the Back
 * button does not collect a redirect entry. Only rewrites once the canonical
 * target actually exists, otherwise a still-hydrating page would strand the URL
 * on an anchor that resolves to nothing.
 */
function rewriteLegacyHash(): string {
  const hash = currentHash();
  if (!hash) return hash;

  const canonical = HASH_ALIASES[hash];
  if (!canonical || canonical === hash) return hash;
  if (!document.getElementById(canonical)) return hash;

  const { pathname, search } = window.location;
  window.history.replaceState(null, '', `${pathname}${search}#${canonical}`);
  return canonical;
}

/**
 * Safety net for anchor landing. Native hash navigation resolves before the
 * navbar is measured, fonts settle and the desktop story stage injects its
 * height, so the position is re-corrected on a timer ladder.
 *
 * Deliberately mounted with no dependencies: re-running it on locale or theme
 * change would yank a reading user back to whatever hash is still in the URL.
 * Re-measurement is handled by useNavHeight's ResizeObserver instead.
 */
export function useHashScrollOffset() {
  useEffect(() => {
    const correct = () => {
      const hash = rewriteLegacyHash();
      if (!hash) return;

      const target = document.getElementById(hash);
      if (!target) return;

      const navHeight = getNavOffsetPx();
      const extra = scrollExtraForId(hash);
      const y = target.getBoundingClientRect().top + window.scrollY - navHeight - extra;

      // 'instant', not 'auto': 'auto' defers to :root{scroll-behavior:smooth},
      // which turns the ladder into five smooth scrolls interrupting each other.
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
    };

    const timers = [50, 180, 420, 800, 1200].map((ms) => window.setTimeout(correct, ms));

    window.addEventListener('hashchange', correct);
    window.addEventListener('load', correct);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('hashchange', correct);
      window.removeEventListener('load', correct);
    };
  }, []);
}
