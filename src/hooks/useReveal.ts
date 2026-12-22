'use client';

import { useEffect } from 'react';

/** Nothing may stay hidden longer than this, whatever the observer does. */
const FAILSAFE_MS = 6000;

/**
 * Scroll reveals: a `[data-anim="up"]` block that is still below the screen
 * when the page becomes interactive waits at `data-anim-state="wait"` and
 * rises once as it enters (the transition is in globals.css).
 *
 * Mount once (SiteShell). Blocks already on screen, visitors without JS and
 * `prefers-reduced-motion` never see a hidden state.
 */
export function useReveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const waiting = Array.from(document.querySelectorAll<HTMLElement>('[data-anim="up"]')).filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight,
    );
    const show = (el: HTMLElement) => {
      if (el.dataset.animState === 'wait') el.dataset.animState = 'shown';
    };
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          show(entry.target as HTMLElement);
        }),
      { threshold: 0.05 },
    );
    waiting.forEach((el) => {
      el.dataset.animState = 'wait';
      io.observe(el);
    });
    const failsafe = window.setTimeout(() => waiting.forEach(show), FAILSAFE_MS);

    return () => {
      window.clearTimeout(failsafe);
      io.disconnect();
      waiting.forEach((el) => delete el.dataset.animState);
    };
  }, []);
}
