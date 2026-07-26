'use client';

import { socials } from '@/content/socials';
import { useI18n } from '@/i18n/useI18n';
import { BrandIcon } from './BrandIcon';

/**
 * Official links as pills. VGen and Carrd have no simple-icons entry, so
 * `content/socials` omits their `icon` and the pill renders as a bare wordmark —
 * the icon slot is not emitted at all, so `gap` never leaves a hole. The glyph
 * inherits `currentColor`, which is what makes it follow the hover colour.
 */
export function SocialCards() {
  const { t } = useI18n();

  return (
    <section id="socials" className="border-t border-divider">
      <div className="mx-auto w-full max-w-[1120px] px-5 py-9 sm:px-8 sm:py-12 lg:px-20 lg:py-16">
        <div data-anim="up">
          <p className="text-[11.5px] font-bold uppercase tracking-[.12em] text-accent lg:text-xs">
            {t('socials.eyebrow')}
          </p>
          <h2 className="mt-2 text-[22px] font-bold tracking-[-0.01em] text-ink lg:text-[28px]">
            {t('socials.title')}
          </h2>
          <p className="mt-1 text-[13.5px] text-muted lg:text-[15px]">{t('socials.intro')}</p>
        </div>

        <div data-anim="stagger" className="mt-[18px] flex flex-wrap gap-2 lg:mt-[22px] lg:gap-2.5">
          {socials.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-pill border border-border bg-card px-[18px] py-2.5 text-[13.5px] font-semibold text-muted transition duration-300 hover:border-accent hover:text-accent2"
            >
              {social.icon ? <BrandIcon name={social.icon} size={14} className="shrink-0" /> : null}
              {social.label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
