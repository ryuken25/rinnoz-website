'use client';

import { useEffect } from 'react';
import gsap from 'gsap';

const SEL_ANY = '[data-anim]';
const SEL_HERO = '[data-anim="hero"]';
const SEL_UP = '[data-anim="up"]';
const SEL_STAGGER = '[data-anim="stagger"]';
const SEL_FLOAT = '[data-anim="float"]';
const SEL_MOON = '[data-anim="moon"]';
const SEL_TWINKLE = '[data-anim="twinkle"]';

/** Nothing may stay hidden longer than this, whatever the observer does. */
const FAILSAFE_MS = 6000;
const RESCAN_DEBOUNCE_MS = 150;

const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const kids = (el: HTMLElement) => Array.from(el.children) as HTMLElement[];

function setChildren(el: HTMLElement, vars: gsap.TweenVars) {
  const children = kids(el);
  if (children.length) gsap.set(children, vars);
}

/**
 * Scroll-reveal + ambient loops driven by `data-anim` attributes:
 *
 *   hero     fade-up stagger on mount
 *   up       y 26 → 0 when it enters the viewport
 *   stagger  children y 22 → 0, staggered
 *   float / moon / twinkle   looping ambience
 *
 * Mount once (SiteShell). New `[data-anim]` nodes — modals, the desktop story
 * swap, lightbox — are picked up by a MutationObserver.
 *
 * `prefers-reduced-motion: reduce` skips every animation and leaves the markup
 * untouched, which means visible: nothing is hidden by CSS, only by GSAP.
 */
export function useReveal() {
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      all(SEL_ANY).forEach((el) => {
        el.dataset.rzShown = '1';
      });
      return;
    }

    const timers: number[] = [];

    const show = (el: HTMLElement) => {
      if (el.dataset.rzShown) return;
      el.dataset.rzShown = '1';
      if (el.getAttribute('data-anim') === 'up') {
        gsap.to(el, { y: 0, opacity: 1, duration: 0.65, ease: 'power2.out' });
        return;
      }
      const children = kids(el);
      if (children.length) {
        gsap.to(children, { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power2.out' });
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          show(entry.target as HTMLElement);
        });
      },
      { threshold: 0.05 },
    );

    // Loop delays are staggered by index, so keep counting across rescans.
    let twinkleIndex = 0;

    const arm = () => {
      all(SEL_HERO).forEach((el) => {
        if (el.dataset.rzArmed) return;
        el.dataset.rzArmed = '1';
        el.dataset.rzShown = '1';
        const children = kids(el);
        if (children.length) {
          gsap.from(children, { y: 26, opacity: 0, duration: 0.7, stagger: 0.12, ease: 'power2.out' });
        }
      });

      const batch: HTMLElement[] = [];

      all(SEL_UP).forEach((el) => {
        if (el.dataset.rzArmed) return;
        el.dataset.rzArmed = '1';
        gsap.set(el, { y: 26, opacity: 0 });
        batch.push(el);
        io.observe(el);
      });

      all(SEL_STAGGER).forEach((el) => {
        if (el.dataset.rzArmed) return;
        el.dataset.rzArmed = '1';
        setChildren(el, { y: 22, opacity: 0 });
        batch.push(el);
        io.observe(el);
      });

      if (batch.length) {
        timers.push(window.setTimeout(() => batch.forEach(show), FAILSAFE_MS));
      }

      all(SEL_FLOAT).forEach((el) => {
        if (el.dataset.rzArmed) return;
        el.dataset.rzArmed = '1';
        gsap.to(el, { y: -8, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      });

      all(SEL_MOON).forEach((el) => {
        if (el.dataset.rzArmed) return;
        el.dataset.rzArmed = '1';
        gsap.to(el, { rotate: -14, y: -4, duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      });

      all(SEL_TWINKLE).forEach((el) => {
        if (el.dataset.rzArmed) return;
        el.dataset.rzArmed = '1';
        const i = twinkleIndex++;
        gsap.to(el, {
          opacity: 0.2,
          scale: 0.6,
          duration: 1.1 + (i % 3) * 0.4,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
          delay: (i % 6) * 0.25,
        });
      });
    };

    arm();

    let rescan = 0;
    const mo = new MutationObserver(() => {
      window.clearTimeout(rescan);
      rescan = window.setTimeout(arm, RESCAN_DEBOUNCE_MS);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(rescan);
      io.disconnect();
      mo.disconnect();
      // Leave the DOM as we found it, so a remount (React StrictMode in dev)
      // re-arms from scratch instead of stranding elements at opacity 0.
      all(SEL_ANY).forEach((el) => {
        const children = kids(el);
        gsap.killTweensOf(el);
        gsap.set(el, { clearProps: 'all' });
        if (children.length) {
          gsap.killTweensOf(children);
          gsap.set(children, { clearProps: 'all' });
        }
        delete el.dataset.rzArmed;
        delete el.dataset.rzShown;
      });
    };
  }, []);
}
