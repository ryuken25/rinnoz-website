'use client';

import { useI18n } from '@/i18n/useI18n';
import { useContent } from './cms/ContentProvider';
import { openOrder } from '@/lib/orderBus';
import { scrollToSection } from '@/lib/scrollToSection';
import { BrandIcon } from './BrandIcon';

export function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();
  const { socials, layout } = useContent();
  // Same order as the page (set in /admin); the order form is reached through the CTA instead.
  const NAV_IDS = layout.order.filter((id) => id !== 'order');

  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToSection(id, 'smooth');
  };

  return (
    <footer className="relative overflow-hidden border-t border-border bg-footbg px-5 pb-28 pt-16 sm:px-8 md:pb-10 lg:px-10">
      {/* the witch flies past */}
      <div aria-hidden="true" className="rz-flight top-6" style={{ animation: 'rz-flyd 16s linear infinite' }}>
        <div className="rz-rider">
          <span className="rz-trail text-[8px]">✧</span>
          <span className="rz-trail text-[12px]">✦</span>
          <span className="rz-trail text-[9px]">✦</span>
          <svg width="84" height="30" viewBox="0 0 96 40" fill="none" aria-hidden="true">
            <path d="M38 21 C28 12 14 8 5 11 C9 17 9 25 6 31 C15 33 29 29 38 21 Z" fill="currentColor" opacity=".9" />
            <line x1="38" y1="14" x2="36" y2="28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".65" />
            <line x1="38" y1="21" x2="90" y2="17" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <div className="relative z-[1] mx-auto max-w-[1180px]">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-3 font-display text-[clamp(3rem,9vw,5.5rem)] font-semibold leading-none text-ink">
              <span aria-hidden="true" className="text-[.55em] text-accent">☾</span>
              RinnOZ
              <span aria-hidden="true" className="text-[.55em] text-accent">☽</span>
            </p>
            <p className="mt-4 max-w-[36ch] text-[14.5px] leading-[1.7] text-muted">{t('footer.tagline')}</p>
            <button type="button" onClick={() => openOrder()} className="btn-spell mt-6 text-[14px]">
              <span aria-hidden="true">✦</span>
              {t('nav.cta')}
            </button>
          </div>

          <nav aria-label={t('footer.navTitle')}>
            <p className="ornament">{t('footer.navTitle')}</p>
            <ul className="mt-5 grid list-none grid-cols-2 gap-x-6 gap-y-1 p-0 lg:grid-cols-1">
              {NAV_IDS.map((id) => (
                <li key={id}>
                  <a href={`#${id}`} onClick={jump(id)} className="inline-flex min-h-[40px] items-center font-display text-[20px] text-muted transition hover:text-accent2">
                    {t(`nav.${id}`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="ornament">{t('footer.findTitle')}</p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {socials.filter((s) => s.icon).map((s) => (
                <a
                  key={s.id}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card text-faint transition hover:-translate-y-0.5 hover:border-accent hover:text-accent2"
                >
                  <BrandIcon name={s.icon!} size={s.icon === 'fiverr' ? 26 : 17} />
                </a>
              ))}
            </div>
            <p className="mt-5 text-[13.5px] leading-relaxed text-faint">
              {t('footer.emailLabel')}{' '}
              <a href="mailto:takayuki.rinnozuki@gmail.com" className="break-all text-muted underline-offset-2 hover:text-accent2 hover:underline">
                takayuki.rinnozuki@gmail.com
              </a>
            </p>
          </div>
        </div>

        <div className="rule-gold mt-14" />
        <div className="mt-6 flex flex-col gap-3 text-[12.5px] text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} RinnOZ · {t('footer.rights')}
          </p>
          <a href="#top" onClick={jump('top')} className="inline-flex min-h-[40px] items-center gap-1.5 font-semibold text-accent2">
            {t('footer.backToTop')} <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
