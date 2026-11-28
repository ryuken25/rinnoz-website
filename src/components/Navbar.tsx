'use client';

import { useEffect, useState } from 'react';
import { ScrollBroom } from './ScrollBroom';
import { useI18n } from '@/i18n/useI18n';
import { LOCALES, LOCALE_LABELS } from '@/i18n/config';
import { scrollToSection } from '@/lib/scrollToSection';
import { openOrder } from '@/lib/orderBus';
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

  // Transparent over the hero, solid once the page moves.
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
    <nav
      data-site-navbar
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${scrolled || open ? 'border-border bg-navbg backdrop-blur-lg' : 'border-transparent bg-transparent'}`}
    >
      <AdminBar />
      <ScrollBroom />
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            go('top');
          }}
          className="flex shrink-0 items-center gap-1.5 font-display text-[23px] font-semibold tracking-tight text-ink"
        >
          <span aria-hidden="true" className="text-[18px] text-accent">
            ☾
          </span>
          RinnOZ
          <span aria-hidden="true" className="hidden text-[18px] text-accent sm:inline">
            ☽
          </span>
        </a>

        <div className="hidden items-center gap-1 lg:flex">
          {LINK_IDS.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault();
                go(id);
              }}
              aria-current={active === id ? 'true' : undefined}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                active === id ? 'text-accent2' : 'text-muted hover:text-accent2'
              }`}
            >
              {t(`nav.${id}`)}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t('nav.language')}
            className="hidden items-center rounded-full bg-chipbg p-[3px] sm:flex"
          >
            {LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                aria-pressed={locale === code}
                className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold transition ${
                  locale === code ? 'bg-card text-accent2 shadow-sm' : 'text-faint hover:text-accent2'
                }`}
              >
                {LOCALE_LABELS[code]}
              </button>
            ))}
          </div>

          <ThemeToggle compact />

          <a
            href="#order"
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              openOrder();
            }}
            className="btn-spell min-h-[40px] px-4 py-2 text-[13px] sm:px-[18px] sm:text-[13.5px]"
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
            className="flex flex-col gap-1 p-1.5 lg:hidden"
          >
            <span aria-hidden="true" className="h-0.5 w-[18px] rounded bg-ink" />
            <span aria-hidden="true" className="h-0.5 w-[18px] rounded bg-ink" />
            <span aria-hidden="true" className="h-0.5 w-3 rounded bg-ink" />
          </button>
        </div>
      </div>

      {open ? (
        <div id="nav-mobile-menu" className="border-t border-border bg-navbg px-4 py-3 lg:hidden">
          <div className="flex flex-col">
            {LINK_IDS.map((id) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(id);
                }}
                className="rounded-lg px-2 py-2.5 text-[15px] font-medium text-muted transition hover:bg-soft hover:text-accent2"
              >
                {t(`nav.${id}`)}
              </a>
            ))}
          </div>
          {/* On phones the language switch lives here instead of the bar. */}
          <div role="group" aria-label={t('nav.language')} className="mt-2 flex gap-2 border-t border-border pt-3 sm:hidden">
            {LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                aria-pressed={locale === code}
                className={`min-h-[40px] flex-1 rounded-full text-[13px] font-bold transition ${
                  locale === code ? 'bg-soft text-accent2' : 'bg-chipbg text-faint'
                }`}
              >
                {LOCALE_LABELS[code]}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </nav>
  );
}
