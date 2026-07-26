'use client';

import { processSteps } from '@/content/process';
import { useI18n } from '@/i18n/useI18n';

/**
 * The seven commission steps. Ordering and the printed ordinals come from
 * `content/process`; the labels come from `process.steps` in the dictionary and
 * pair to that list **by index**.
 *
 * The hover lift sits on the inner card, not on the `<li>`: `useReveal` leaves an
 * inline `transform` on every direct child of `[data-anim="stagger"]`, and an
 * inline transform beats a Tailwind hover class.
 */
export function ProcessTimeline() {
  const { t, ta } = useI18n();
  const labels = ta<string>('process.steps');

  return (
    <section id="process" className="border-t border-divider">
      <div className="mx-auto w-full max-w-[1120px] px-5 py-9 sm:px-8 sm:py-12 lg:px-20 lg:py-16">
        <div data-anim="up">
          <p className="text-[11.5px] font-bold uppercase tracking-[.12em] text-accent lg:text-xs">
            {t('process.eyebrow')}
          </p>
          <h2 className="mt-2 text-[22px] font-bold tracking-[-0.01em] text-ink lg:text-[28px]">
            {t('process.title')}
          </h2>
          <p className="mt-1 text-[13.5px] text-muted lg:text-[15px]">{t('process.intro')}</p>
        </div>

        <ol
          data-anim="stagger"
          className="mt-[18px] grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-3 lg:mt-[26px] lg:grid-cols-4 xl:grid-cols-7 xl:gap-3"
        >
          {processSteps.map((step, i) => (
            <li key={step.key}>
              <div className="h-full rounded-card border border-border bg-card p-4 transition duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-[0_10px_26px_rgba(120,90,230,.22)]">
                <span className="font-mono text-xs font-bold text-accent">{step.n}</span>
                <span className="mt-2 block break-words text-[13.5px] font-semibold leading-snug text-ink">
                  {labels[i]}
                </span>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-3.5 text-[12.5px] text-muted lg:text-[13.5px]">{t('process.note')}</p>
      </div>
    </section>
  );
}
