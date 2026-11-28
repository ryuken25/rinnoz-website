'use client';

import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';

/**
 * Terms of Service, worded after the commission Carrd (rinnoz.carrd.co). Each
 * rule is a plain string in `terms.rules`; the list is ordered as the artist
 * wrote it, so keep new rules appended rather than re-sorted.
 */
export function TermsSection() {
  const { t, ta } = useI18n();
  const rules = ta<string>('terms.rules');

  return (
    <section id="terms" className="relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <SectionHeading eyebrow={t('terms.eyebrow')} title={t('terms.title')} intro={t('terms.intro')} />

      <div data-anim="up" className="grimoire mt-10 px-5 py-6 sm:px-8 sm:py-8 lg:mt-14 lg:px-10 lg:py-10">
        <ol className="grid list-none gap-x-10 gap-y-5 p-0 md:grid-cols-2">
          {rules.map((rule, i) => (
            <li key={rule} className="flex gap-4">
              <span aria-hidden="true" className="w-7 flex-none pt-0.5 text-right font-display text-[20px] font-semibold leading-none text-accent">
                {i + 1}.
              </span>
              <p className="min-w-0 text-[14.5px] leading-[1.65] text-muted">{rule}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 border-t border-divider pt-5 text-[13.5px] italic text-faint">{t('terms.agree')}</p>
      </div>
    </section>
  );
}
