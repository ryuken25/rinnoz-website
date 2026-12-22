'use client';

import { useI18n } from '@/i18n/useI18n';
import { orderEmail } from '@/content/socials';
import { useContent } from './cms/ContentProvider';
import { openOrder } from '@/lib/orderBus';
import { scrollToSection } from '@/lib/scrollToSection';
import { Crescent } from './Crescent';
import { WitchHat } from './Witchery';

export function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();
  const { layout } = useContent();
  // Same order as the page (set in /admin); the order form is reached through the CTA instead.
  const NAV_IDS = layout.order.filter((id) => id !== 'order');

  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToSection(id, 'smooth');
  };

  return (
    <footer className="overflow-hidden bg-footbg pb-28 pt-16 text-ink md:pb-8 lg:pt-20">
      <div className="wrap">
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="max-w-[24ch] text-[1.4rem] font-medium leading-[1.35]">{t('footer.tagline')}</p>
            <button type="button" onClick={() => openOrder()} className="btn-spell mt-7">
              {t('nav.cta')}
            </button>
          </div>

          <nav aria-label={t('footer.navTitle')} className="lg:col-span-3">
            <p className="text-[.95rem] text-faint">{t('footer.navTitle')}</p>
            <ul className="mt-3 grid list-none grid-cols-2 gap-x-6 p-0 lg:grid-cols-1">
              {NAV_IDS.map((id) => (
                <li key={id}>
                  <a href={`#${id}`} onClick={jump(id)} className="inline-flex min-h-[44px] items-center text-[1.05rem] font-medium transition-colors duration-150 hover:text-accent">
                    {t(`nav.${id}`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-4">
            <p className="text-[.95rem] text-faint">{t('footer.findTitle')}</p>
            <p className="mt-3 text-[1rem] text-muted">{t('footer.emailLabel')}</p>
            <a href={`mailto:${orderEmail}`} className="link inline-flex min-h-[44px] items-center text-[clamp(.95rem,4.2vw,1.05rem)] font-medium">
              {orderEmail}
            </a>
          </div>
        </div>

        <p className="mt-16 flex items-center gap-[.12em] font-display text-[clamp(5rem,24.5vw,21.5rem)] font-semibold leading-[.8] tracking-[-.03em] lg:mt-20">
          <span className="relative flex-none">
            <Crescent className="h-[.52em] w-[.52em] text-moon" />
            <WitchHat className="absolute -left-[.05em] bottom-[66%] w-[.5em] max-w-none" />
          </span>
          <span>RinnOZ</span>
        </p>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-5 text-[.92rem] text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} RinnOZ · {t('footer.rights')}
          </p>
          <a href="#top" onClick={jump('top')} className="link inline-flex min-h-[44px] items-center font-semibold text-ink">
            {t('footer.backToTop')} ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
