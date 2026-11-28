'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Scroll-linked effects, all opt-in through data attributes:
 *
 *   data-parallax="-60"  drift this many px over the element's time on screen
 *   data-rule            gold underline draws in (scaleX 0 → 1) on enter
 *   data-rail            process rail fills as its section scrolls past
 *
 * Mount once (SiteShell). Skipped for `prefers-reduced-motion`, which leaves
 * rules and rails at their static CSS state (rules visible, rails empty → shown
 * full via the fallback below).
 *
 * Kept separate from `useReveal` on purpose: reveal tweens own `transform` on
 * `[data-anim]` children, these own `transform` on different nodes, so the two
 * never fight over the same inline style.
 */
export function useScrollFx() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rails = Array.from(document.querySelectorAll<HTMLElement>('[data-rail]'));

    if (reduce) {
      rails.forEach((el) => (el.style.transform = 'none'));
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // Parallax only where there is a pointer and room: on phones it mostly
      // reads as layout jitter.
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        document.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
          const dist = Number(el.dataset.parallax) || 0;
          gsap.to(el, {
            y: dist,
            ease: 'none',
            scrollTrigger: { trigger: el.closest('section,header') ?? el, start: 'top top', end: 'bottom top', scrub: 0.6 },
          });
        });
      });

      document.querySelectorAll<HTMLElement>('[data-rule]').forEach((el) => {
        gsap.fromTo(
          el,
          { scaleX: 0 },
          { scaleX: 1, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } },
        );
      });

      rails.forEach((el) => {
        const horizontal = window.matchMedia('(min-width: 1024px)').matches;
        gsap.fromTo(
          el,
          horizontal ? { scaleX: 0 } : { scaleY: 0 },
          {
            ...(horizontal ? { scaleX: 1 } : { scaleY: 1 }),
            ease: 'none',
            scrollTrigger: { trigger: el.parentElement, start: 'top 75%', end: 'bottom 55%', scrub: 0.5 },
          },
        );
      });
    });

    // Late layout shifts (fonts, images) move trigger positions.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh).catch(() => {});

    return () => {
      window.removeEventListener('load', refresh);
      ctx.revert();
    };
  }, []);
}
