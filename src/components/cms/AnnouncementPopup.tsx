'use client';

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { useContent } from './ContentProvider';

const SEEN_KEY = 'rinnoz-announcement-seen';

/** Small stable hash, so editing the text in /admin shows a "once" popup again. */
function fingerprint(parts: (string | undefined)[]) {
  let h = 0;
  for (const ch of parts.join('\u0001')) h = (Math.imul(31, h) + ch.charCodeAt(0)) | 0;
  return String(h >>> 0);
}

/**
 * The announcement pop-up from /admin ("Pengumuman"). Opens shortly after the
 * page loads when switched on. Closes on Escape, the backdrop or the button,
 * traps focus while open and restores the previous `body.overflow` (it can
 * sit before the order modal in the same visit).
 */
export function AnnouncementPopup() {
  const { announcement: a } = useContent();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const hasContent = Boolean(a.title?.trim() || a.body?.trim() || a.image);
  const id = fingerprint([a.title, a.body, a.image?.lg, a.buttonLabel, a.buttonHref]);

  useEffect(() => {
    if (!a.enabled || !hasContent) return;
    if (a.frequency === 'once') {
      try {
        if (localStorage.getItem(SEEN_KEY) === id) return;
      } catch {
        /* storage blocked: just show it */
      }
    }
    // Someone who already opened the order form or an artwork is not interrupted.
    const timer = window.setTimeout(() => {
      if (!document.querySelector('[role="dialog"]')) setOpen(true);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [a.enabled, a.frequency, hasContent, id]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab' || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>('a[href],button');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    setOpen(false);
    if (a.frequency === 'once') {
      try {
        localStorage.setItem(SEEN_KEY, id);
      } catch {
        /* ignore */
      }
    }
  }

  if (!open) return null;
  const external = a.buttonHref?.startsWith('https://');
  const paragraphs = (a.body ?? '').trim().split(/\n\s*\n/).filter(Boolean);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6" role="presentation">
      <button type="button" aria-hidden="true" tabIndex={-1} onClick={close} className="rz-announce-backdrop absolute inset-0 bg-black/70" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={a.title?.trim() ? 'rz-announce-title' : undefined}
        aria-label={a.title?.trim() ? undefined : t('common.announcement')}
        className="rz-announce-panel grimoire relative max-h-[88svh] w-full max-w-[460px] overflow-y-auto p-6 sm:p-7"
      >
        <button
          ref={closeBtn}
          type="button"
          onClick={close}
          aria-label={t('common.close')}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-[18px] text-muted transition hover:bg-chipbg hover:text-ink"
        >
          ✕
        </button>
        <p className="eyebrow">{t('common.announcement')}</p>
        {a.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={a.image.lg} alt="" className="mt-4 w-full rounded-card object-cover" />
        ) : null}
        {a.title?.trim() ? (
          <h2 id="rz-announce-title" className="mt-3 pr-8 font-display text-[34px] font-semibold leading-tight text-ink">
            {a.title}
          </h2>
        ) : null}
        {paragraphs.map((p, i) => (
          <p key={i} className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-muted">
            {p}
          </p>
        ))}
        <div className="mt-6 flex flex-wrap gap-2">
          {a.buttonLabel?.trim() && a.buttonHref ? (
            <a
              href={a.buttonHref}
              {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
              onClick={close}
              className="btn-spell text-[14.5px]"
            >
              {a.buttonLabel}
            </a>
          ) : null}
          <button type="button" onClick={close} className="btn-quiet text-[14.5px]">
            {t('common.okClose')}
          </button>
        </div>
      </div>
    </div>
  );
}
