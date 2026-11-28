'use client';

import { processSteps } from '@/content/process';
import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';

type StepCopy = { title: string; body: string };

/**
 * The commission steps on a rail: vertical on phones, horizontal from `lg`.
 * `data-rail` is scrubbed by `useScrollFx` so the gold line fills as you scroll
 * through the section. Copy pairs to `content/process` **by index**.
 */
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
        <ol data-anim="stagger" className="relative grid list-none gap-7 p-0 lg:grid-cols-6 lg:gap-5">
          {processSteps.map((step, i) => (
            <li key={step.key}>
              <div className="flex gap-4 lg:flex-col lg:gap-5">
                <span className="rune-num" aria-hidden="true">
                  {step.n}
                </span>
                <div className="min-w-0 pt-1.5 lg:pt-0">
                  <h3 className="font-display text-[21px] font-semibold leading-tight text-ink">
                    <span className="sr-only">{i + 1}. </span>
                    {steps[i]?.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{steps[i]?.body}</p>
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
