'use client';

import { useEffect } from 'react';
import { onFirstScroll } from '@/lib/loadGsap';

/**
 * Scroll-linked motion. There is one: the hero moon (`data-moon`) slides out
 * from behind the artwork while the hero leaves the screen, so the crescent
 * waxes as you read on. Transform only, scrubbed, nothing is pinned.
 *
 * Mount once (SiteShell). Skipped for `prefers-reduced-motion`.
 */
export function useScrollFx() {
  useEffect(() => {
    const moon = document.querySelector<HTMLElement>('[data-moon]');
    if (!moon || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    return onFirstScroll(({ gsap }) => {
      const tween = gsap.to(moon, {
        xPercent: -13,
        yPercent: 11,
        ease: 'none',
        scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: 0.4 },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        gsap.set(moon, { clearProps: 'transform' });
      };
    });
  }, []);
}
