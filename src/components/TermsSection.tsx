'use client';

import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';
import { Candles } from './Witchery';

/**
 * Terms of Service, worded after the commission Carrd (rinnoz.carrd.co). Each
 * rule is a plain string in `terms.rules`; the list is ordered as the artist
 * wrote it, so keep new rules appended rather than re-sorted.
 */
export function TermsSection() {
  const { t, ta } = useI18n();
  const rules = ta<string>('terms.rules');

  return (
    <section id="terms" className="band band-flip sect">
      <div className="wrap">
        <SectionHeading title={t('terms.title')} intro={t('terms.intro')} />
        <div className="relative mt-20 lg:mt-16">
          <Candles className="absolute bottom-full right-0 w-[104px] sm:right-6 sm:w-[150px] lg:w-[200px]" />
        </div>
        <ol className="list-none gap-x-12 p-0 lg:columns-2">
          {rules.map((rule, i) => (
            <li key={i} className="flex break-inside-avoid gap-5 border-t border-border py-4 sm:gap-7 sm:py-5">
              <span aria-hidden="true" className="w-8 flex-none text-[1.2rem] font-bold leading-[1.4] text-accent">
                {i + 1}
              </span>
              <p className="max-w-[60ch] text-[1.03rem] leading-[1.6] text-ink">{rule}</p>
            </li>
          ))}
        </ol>
        <div className="border-t-2 border-ink pt-5 lg:mt-6">
          <p className="max-w-[72ch] text-[1.05rem] font-medium leading-[1.6] text-ink">{t('terms.agree')}</p>
        </div>
      </div>
    </section>
  );
}
