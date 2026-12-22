'use client';

import { useEffect, useRef } from 'react';
import { onFirstScroll } from '@/lib/loadGsap';

/**
 * Reading progress along the bottom edge of the navbar. A thin line
 * fills with the scroll (GSAP scrub) and a little broom rides its tip; once the
 * page is read to the end the broom takes off and flies out to the right,
 * leaving a few sparks. Scrolling back up brings it home.
 *
 * Absolutely positioned, so it never changes the navbar's measured height
 * (`useNavHeight` depends on that). Reduced motion keeps the line, drops the flight.
 */
export function ScrollBroom() {
  const fill = useRef<HTMLDivElement>(null);
  const rider = useRef<HTMLDivElement>(null);
  const sparks = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const line = fill.current;
    const broom = rider.current;
    const trail = sparks.current;
    if (!line || !broom || !trail) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    return onFirstScroll(({ gsap, ScrollTrigger }) => {
      let flown = false;
      let flight: gsap.core.Timeline | null = null;
      const ctx = gsap.context(() => {
        gsap.set(line, { scaleX: 0, transformOrigin: '0 50%' });
        gsap.set(broom, { xPercent: -50, x: 0, y: 0, rotate: 0, opacity: 0 });

        const place = (p: number) => {
          if (flown) return;
          gsap.to(broom, { x: p * window.innerWidth, opacity: p > 0.01 ? 1 : 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
        };

        const takeOff = () => {
          if (flown || reduce) return;
          flown = true;
          flight?.kill();
          flight = gsap
            .timeline()
            .to(broom, { y: 6, rotate: 8, duration: 0.18, ease: 'power1.in' })
            .to(broom, { x: window.innerWidth + 120, y: 70, rotate: -18, duration: 1.1, ease: 'power2.in' })
            .to(broom, { opacity: 0, duration: 0.2 }, '-=0.2')
            .fromTo(
              trail.children,
              { opacity: 0, x: () => window.innerWidth - 40, y: 0, scale: 0.4 },
              {
                opacity: 1,
                x: () => window.innerWidth - 40 - gsap.utils.random(20, 140),
                y: () => gsap.utils.random(-6, 40),
                scale: 1,
                duration: 0.35,
                stagger: 0.05,
                ease: 'power2.out',
              },
              0.25,
            )
            .to(trail.children, { opacity: 0, duration: 0.6, stagger: 0.05 }, '>-0.1');
        };

        const comeHome = () => {
          if (!flown) return;
          flown = false;
          flight?.kill();
          gsap.set(trail.children, { opacity: 0 });
          gsap.fromTo(
            broom,
            { x: -60, y: -20, rotate: 0, opacity: 0 },
            { x: window.innerWidth * 0.95, y: 0, opacity: 1, duration: 0.7, ease: 'power2.out' },
          );
        };

        ScrollTrigger.create({
          start: 0,
          end: 'max',
          onUpdate: (self) => {
            gsap.to(line, { scaleX: self.progress, duration: reduce ? 0 : 0.25, ease: 'none', overwrite: 'auto' });
            if (reduce) return;
            if (self.progress >= 0.995) takeOff();
            else if (self.progress < 0.95) comeHome();
            place(self.progress);
          },
        });
      });

      return () => {
        flight?.kill();
        ctx.revert();
      };
    });
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-0">
      <div className="absolute inset-x-0 -top-px h-[2px] overflow-hidden">
        <div ref={fill} className="h-full w-full origin-left scale-x-0 bg-accent" />
      </div>
      <div ref={rider} className="opacity-0 absolute -top-[13px] left-0 h-[26px] w-[40px] will-change-transform">
        <svg viewBox="0 0 40 26" className="h-full w-full">
          {/* handle */}
          <path d="M2 18 L27 12" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
          {/* binding */}
          <path d="M25.5 10.6 l2.6 3.4" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" />
          {/* bristles */}
          <path d="M27 11 C31 8, 37 7, 39 6 C37 10, 38 14, 39 18 C35 17, 31 16.5, 28.5 15 Z" fill="var(--accent)" />
          <path d="M30 11 L37 8.5 M30.5 13 L38 13 M30 14.8 L37.5 16.5" stroke="var(--bg-solid)" strokeWidth="0.8" strokeLinecap="round" />
          {/* star tied on */}
          <path d="M8 13.5 l1 2 2.2.3 -1.6 1.5 .4 2.2 -2-1.1 -2 1.1 .4-2.2 -1.6-1.5 2.2-.3z" fill="var(--moon)" />
        </svg>
      </div>
      <div ref={sparks} className="absolute -top-1 left-0">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="absolute h-1.5 w-1.5 rounded-full bg-accent opacity-0" />
        ))}
      </div>
    </div>
  );
}
