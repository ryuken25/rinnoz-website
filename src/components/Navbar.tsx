'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { LOCALES, LOCALE_LABELS } from '@/i18n/config';
import { scrollToSection } from '@/lib/scrollToSection';
import { ThemeToggle } from './ThemeToggle';

/**
 * Section ids in nav order. These are the canonical anchors — `useHashScrollOffset`
 * rewrites the pre-redesign ids (`#home`, `#artworks`, …) onto them.
 *
 * The `data-site-navbar` attribute below is load-bearing: `useNavHeight` measures
 * it to publish `--nav-height`, which every anchor offset on the site depends on.
 */
const LINK_IDS = ['gallery', 'pricing', 'process', 'faq', 'order', 'terms'] as const;

export function Navbar() {
  const { t, locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('top');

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
      className="fixed inset-x-0 top-0 z-40 border-b border-border bg-navbg backdrop-blur-lg"
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            go('top');
          }}
          className="flex shrink-0 items-center gap-2 text-[17px] font-extrabold tracking-tight text-ink"
        >
          <span aria-hidden="true" className="text-[18px] text-accent">
            ☾
          </span>
          RinnOZ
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
            className="flex items-center rounded-full bg-chipbg p-[3px]"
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
            className="rounded-full bg-btn px-4 py-2 text-[13px] font-semibold text-white transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(122,104,222,.45)] sm:px-[18px] sm:text-[13.5px]"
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
        </div>
      ) : null}
    </nav>
  );
}
