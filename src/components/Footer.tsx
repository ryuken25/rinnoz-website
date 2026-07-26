'use client';

import { useI18n } from '@/i18n/useI18n';
import { socials } from '@/content/socials';
import { scrollToSection } from '@/lib/scrollToSection';
import { BrandIcon } from './BrandIcon';

/** Socials that get a round icon button; the rest are listed as text links. */
const ICON_LINKS = socials.filter((s) => s.icon);
const TEXT_LINKS = socials.filter((s) => !s.icon);

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="relative overflow-hidden border-t border-border bg-footbg px-5 pb-7 pt-10 sm:px-8 lg:px-20">
      <div
        aria-hidden="true"
        className="rz-flight top-3"
        style={{ animation: 'rz-flyd 16s linear infinite' }}
      >
        <div className="rz-rider">
          <span className="rz-trail text-[8px]">✧</span>
          <span className="rz-trail text-[12px]">✦</span>
          <span className="rz-trail text-[9px]">✦</span>
          <svg width="84" height="30" viewBox="0 0 96 40" fill="none" aria-hidden="true">
            <path
              d="M38 21 C28 12 14 8 5 11 C9 17 9 25 6 31 C15 33 29 29 38 21 Z"
              fill="currentColor"
              opacity=".9"
            />
            <line x1="38" y1="14" x2="36" y2="28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".65" />
            <line x1="38" y1="21" x2="90" y2="17" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <div className="relative z-[1] mx-auto flex max-w-[1120px] flex-col justify-between gap-6 md:flex-row md:items-start">
        <div>
          <span className="flex items-center gap-2 text-[17px] font-extrabold text-ink">
            <span aria-hidden="true" className="text-[18px] text-accent">
              ☾
            </span>
            RinnOZ
          </span>
          <p className="mt-2 max-w-[320px] text-[13.5px] text-muted">{t('footer.tagline')}</p>
        </div>

        <div className="flex flex-col gap-3.5 md:items-end">
          <div className="flex items-center gap-2.5">
            {ICON_LINKS.map((s) => (
              <a
                key={s.href}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label}
                title={s.label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-faint2 transition hover:-translate-y-0.5 hover:text-accent2"
              >
                <BrandIcon name={s.icon!} size={16} />
              </a>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3.5 text-[13px]">
            {TEXT_LINKS.map((s) => (
              <a
                key={s.href}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-muted transition hover:text-accent2"
              >
                {s.label}
              </a>
            ))}
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('top', 'smooth');
              }}
              className="font-bold text-accent2"
            >
              {t('footer.backToTop')} ↑
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
