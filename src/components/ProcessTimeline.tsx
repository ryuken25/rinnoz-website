'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';

type StepCopy = { title: string; body: string };

/**
 * The commission steps as moon phases: a thin crescent for the first step, a
 * full moon when the file is delivered. The steps come straight from the copy
 * (editable in /admin), so the phases are spread over however many there are.
 * The moons start dark and wax once, when the row scrolls into view; without
 * JS or with reduced motion they are simply lit.
 */
export function ProcessTimeline() {
  const { t, ta } = useI18n();
  const steps = ta<StepCopy>('process.steps');
  const list = useRef<HTMLOListElement>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const el = list.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setDark(true);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setDark(false);
        io.disconnect();
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="process" className="band sect">
      <div className="wrap">
        <SectionHeading eyebrow={t('process.eyebrow')} title={t('process.title')} intro={t('process.intro')} />

        <ol
          ref={list}
          className={`mt-14 grid list-none gap-x-7 gap-y-9 p-0 sm:grid-cols-2 lg:mt-20 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none ${dark ? 'is-dark' : ''}`}
        >
          {steps.map((step, i) => (
            <li key={i} className="flex gap-5 lg:flex-col lg:gap-7">
              <span
                className="phase [--phase:60px] lg:[--phase:clamp(76px,7.6vw,112px)]"
                aria-hidden="true"
                style={{ '--i': i, '--lit': (0.16 + (0.84 * i) / Math.max(1, steps.length - 1)).toFixed(3) } as React.CSSProperties}
              >
                <i />
              </span>
              <div>
                <h3 className="text-[1.25rem] font-bold leading-tight text-ink">
                  <span className="sr-only">{i + 1}. </span>
                  {step.title}
                </h3>
                <p className="mt-2 text-[1rem] leading-[1.55] text-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-14 max-w-[60ch] border-t border-border pt-5 text-[1.05rem] leading-[1.6] text-ink lg:mt-20">{t('process.note')}</p>
      </div>
    </section>
  );
}
