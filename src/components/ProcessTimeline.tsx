'use client';

import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';

type StepCopy = { title: string; body: string };

/**
 * The commission steps on a rail: vertical on phones, horizontal from `lg`.
 * `data-rail` is scrubbed by `useScrollFx` so the gold line fills as you scroll
 * through the section. The steps come straight from the copy (editable in
 * /admin), so the admin can add or drop steps; the seal shows a roman numeral.
 */
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const roman = (n: number) => ROMAN[n - 1] ?? String(n);
export function ProcessTimeline() {
  const { t, ta } = useI18n();
  const steps = ta<StepCopy>('process.steps');

  return (
    <section id="process" className="relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <SectionHeading eyebrow={t('process.eyebrow')} title={t('process.title')} intro={t('process.intro')} align="center" />

      <div className="relative mt-12 lg:mt-16">
        <div aria-hidden="true" className="step-rail">
          <i data-rail />
        </div>
        <ol data-anim="stagger" className="relative grid list-none gap-7 p-0 lg:grid-flow-col lg:auto-cols-fr lg:gap-5">
          {steps.map((step, i) => (
            <li key={i}>
              <div className="flex gap-4 lg:flex-col lg:gap-5">
                <span className="rune-num" aria-hidden="true">
                  {roman(i + 1)}
                </span>
                <div className="min-w-0 pt-1.5 lg:pt-0">
                  <h3 className="font-display text-[21px] font-semibold leading-tight text-ink">
                    <span className="sr-only">{i + 1}. </span>
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{step.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <p data-anim="up" className="mx-auto mt-12 max-w-2xl rounded-[16px] border border-dashed border-border bg-notebg px-5 py-4 text-center text-[14px] leading-relaxed text-muted">
        <span aria-hidden="true" className="mr-1 text-accent">☾</span>
        {t('process.note')}
      </p>
    </section>
  );
}
