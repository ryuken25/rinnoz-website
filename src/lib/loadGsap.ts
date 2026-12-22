/**
 * GSAP and ScrollTrigger only drive decoration (the hero moon and the scroll
 * broom), so they load on the first scroll instead of with the page.
 */
export function onFirstScroll(run: (lib: { gsap: typeof import('gsap').default; ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger }) => (() => void) | void) {
  let cancelled = false;
  let cleanup: (() => void) | void;

  const start = async () => {
    window.removeEventListener('scroll', start);
    const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
    if (cancelled) return;
    gsap.registerPlugin(ScrollTrigger);
    cleanup = run({ gsap, ScrollTrigger });
  };
  if (window.scrollY > 0) void start();
  else window.addEventListener('scroll', start, { passive: true });

  return () => {
    cancelled = true;
    window.removeEventListener('scroll', start);
    cleanup?.();
  };
}
