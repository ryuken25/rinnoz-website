'use client';

import { useEffect, useState } from 'react';
import { ScrollBroom } from './ScrollBroom';
import { useI18n } from '@/i18n/useI18n';
import { LOCALES, LOCALE_LABELS } from '@/i18n/config';
import { scrollToSection } from '@/lib/scrollToSection';
import { openOrder } from '@/lib/orderBus';
import { Crescent } from './Crescent';
import { ThemeToggle } from './ThemeToggle';
import { AdminBar } from './cms/AdminBar';
import { useContent } from './cms/ContentProvider';

/**
 * Nav links follow the section order set in /admin (`content.layout`), minus the
 * contact section, which lives in the footer. These are the canonical anchors — `useHashScrollOffset`
 * rewrites the pre-redesign ids (`#home`, `#artworks`, …) onto them.
 *
 * The `data-site-navbar` attribute below is load-bearing: `useNavHeight` measures
 * it to publish `--nav-height`, which every anchor offset on the site depends on.
 */
export function Navbar() {
  const { t, locale, setLocale } = useI18n();
  const LINK_IDS = useContent().layout.order.filter((id) => id !== 'socials');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('top');
  const [scrolled, setScrolled] = useState(false);

  // The hairline under the bar only shows once the page moves.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-35% 0px -55% 0px' },
    );

    ['top', ...LINK_IDS].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
    // The order comes from the server and never changes after load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close the mobile sheet when the viewport grows past the breakpoint — otherwise
  // it stays mounted on rotate/resize while its trigger button is already hidden.
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => {
      if (mq.matches) setOpen(false);
    };
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function go(id: string) {
    setOpen(false);
    scrollToSection(id, 'smooth');
  }

  return (
    <>
    <a href="#main" className="skip-link">
      {t('common.skip')}
    </a>
    <nav
      data-site-navbar
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 bg-navbg ${scrolled || open ? 'border-border' : 'border-transparent'}`}
    >
      <AdminBar />
      <ScrollBroom />
      <div className="wrap flex items-center justify-between gap-3 py-2">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            go('top');
          }}
          className="flex shrink-0 items-center gap-1.5 font-display text-[1.95rem] font-semibold leading-none text-ink"
        >
          <Crescent className="h-[19px] w-[19px] text-moon" />
          RinnOZ
        </a>

        <div className="hidden items-center gap-1 lg:flex xl:gap-2">
          {LINK_IDS.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault();
                go(id);
              }}
              aria-current={active === id ? 'true' : undefined}
              className={`relative px-3 py-2.5 text-[.98rem] font-medium transition-colors duration-150 after:absolute after:inset-x-3 after:bottom-1.5 after:h-[2px] after:origin-left after:bg-accent after:transition-transform after:duration-300 ${
                active === id ? 'text-ink after:scale-x-100' : 'text-muted after:scale-x-0 hover:text-ink'
              }`}
            >
              {t(`nav.${id}`)}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-1 min-[360px]:gap-2">
          <div
            role="group"
            aria-label={t('nav.language')}
            className="hidden items-center sm:flex"
          >
            {LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                aria-pressed={locale === code}
                className={`min-h-[40px] px-2 text-[.88rem] font-semibold transition-colors duration-150 ${
                  locale === code ? 'text-ink underline decoration-accent decoration-2 underline-offset-4' : 'text-faint hover:text-ink'
                }`}
              >
                {LOCALE_LABELS[code]}
              </button>
            ))}
          </div>

          <ThemeToggle />

          <a
            href="#order"
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              openOrder();
            }}
            className="nav-cta btn-spell !min-h-[44px] flex-none whitespace-nowrap !px-3 !py-2 text-[.95rem] min-[360px]:!px-4 sm:!px-5"
          >
            <span className="hidden sm:inline">{t('nav.cta')}</span>
            <span className="sm:hidden">{t('nav.ctaShort')}</span>
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="nav-mobile-menu"
            aria-label={t('nav.menu')}
            className="-mr-2 grid h-11 w-11 place-items-center lg:hidden"
          >
            <span aria-hidden="true" className="relative block h-[14px] w-[22px]">
              <span className={`absolute left-0 h-[2px] w-full bg-ink transition-transform duration-200 ${open ? 'top-[6px] rotate-45' : 'top-[2px]'}`} />
              <span className={`absolute left-0 h-[2px] w-full bg-ink transition-transform duration-200 ${open ? 'top-[6px] -rotate-45' : 'top-[10px]'}`} />
            </span>
          </button>
        </div>
      </div>

      {open ? (
        <div id="nav-mobile-menu" className="panel-in max-h-[calc(100svh-68px)] overflow-y-auto border-t border-border bg-navbg px-[clamp(1.25rem,4.5vw,4rem)] pb-6 pt-3 lg:hidden">
          <div className="flex flex-col">
            {LINK_IDS.map((id) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(id);
                }}
                className="flex items-center border-b border-divider py-2 text-[1.3rem] font-semibold leading-none text-ink transition-colors duration-150 hover:text-accent"
              >
                {t(`nav.${id}`)}
              </a>
            ))}
          </div>
          {/* On phones the language switch lives here instead of the bar. */}
          <div role="group" aria-label={t('nav.language')} className="mt-5 flex gap-6 sm:hidden">
            {LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                aria-pressed={locale === code}
                className={`text-left text-[1.05rem] font-semibold ${
                  locale === code ? 'text-ink underline decoration-accent decoration-2 underline-offset-4' : 'text-faint'
                }`}
              >
                {LOCALE_LABELS[code]}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </nav>
    </>
  );
}
