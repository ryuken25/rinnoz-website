'use client';

import Image from 'next/image';
import { Crescent } from './Crescent';
import { useCallback, useEffect, useRef } from 'react';
import { useGalleryItems } from './cms/useGalleryItems';
import { useI18n } from '@/i18n/useI18n';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Props = {
  /** Index into `gallery`, or `null` when the lightbox is closed. */
  index: number | null;
  /** Fires on prev/next (wraps around) — the parent holds the index. */
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** "Order one like this" — receives the artwork that was on screen. */
  onOrder: (index: number) => void;
};

export function Lightbox({ index, onIndexChange, onClose, onOrder }: Props) {
  const { t } = useI18n();
  const gallery = useGalleryItems();
  const panelRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const open = index !== null;
  const total = gallery.length;

  const step = useCallback(
    (delta: number) => {
      if (index === null) return;
      onIndexChange((index + delta + total) % total);
    },
    [index, onIndexChange, total],
  );

  // Body scroll lock + focus handling. Keyed on `open` only, so paging through
  // artworks does not re-run it and steal focus back to the panel.
  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    return () => {
      // Restore whatever was there before rather than clearing to '' — another
      // overlay (the order modal) may have set it.
      document.body.style.overflow = previousOverflow;
      trigger?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        step(-1);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        step(1);
        return;
      }
      if (event.key !== 'Tab') return;

      // Focus trap: cycle within the panel instead of escaping to the page
      // behind the scrim.
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, step]);

  if (index === null) return null;

  const item = gallery[index];
  if (!item) return null;
  const { title, meta } = item;
  const full = item.image.original ?? item.image.lg;

  return (
    <div
      // The scrim stays dark in both themes, so the controls on top of it are
      // deliberately hard-coded white rather than themed.
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(18,6,33,.95)] p-4 sm:p-8 md:p-12"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative my-auto flex w-full max-w-[960px] flex-col items-center gap-3.5"
        onTouchStart={(event) => {
          touchX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          touchX.current = null;
          const end = event.changedTouches[0]?.clientX;
          if (start === null || end === undefined) return;
          const dx = end - start;
          if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
        }}
      >
        <div className="flex w-full items-center justify-between gap-3">
          <span aria-live="polite" className="text-[.95rem] text-white/75">
            {t('gallery.lightbox.counter', { current: index + 1, total })}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-pill px-2 py-1 text-[1rem] text-white/85 transition hover:text-white"
          >
            {t('gallery.lightbox.close')} <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div
          className="relative h-[min(420px,56vh)] w-full bg-contain bg-center bg-no-repeat md:h-[min(680px,62vh)]"
          // The small WebP is already cached from the grid, so it shows instantly
          // while the large one loads on top of it.
          style={{ backgroundImage: `url(${item.image.sm})` }}
        >
          <picture key={item.image.lg}>
            {/* Phones get a 1080px file for the bundled art, about half the bytes. */}
            {item.image.lg.startsWith('/rinnozuki/opt/') ? (
              <source media="(max-width: 767px)" srcSet={item.image.lg.replace('-lg.webp', '-md.webp')} />
            ) : null}
            {/* Not `priority`: its preload ignores the phone source and would fetch both files. */}
            <Image src={item.image.lg} alt={title} fill loading="eager" fetchPriority="high" sizes="(min-width: 768px) 720px, 100vw" className="object-contain" />
          </picture>
        </div>

        <div className="flex w-full items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t('common.prev')}
            className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#542C7F] text-[#F8F5AE] transition hover:bg-[#634389]"
          >
            <Crescent className="h-5 w-5 rotate-[26deg]" />
          </button>
          <div aria-live="polite" className="min-w-0 text-center">
            <p className="font-display text-[1.9rem] font-semibold leading-none text-white">{title}</p>
            {meta && <p className="mt-1.5 text-[.97rem] text-white/75">{meta}</p>}
            <a
              href={full}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center text-[.93rem] text-white/75 underline-offset-2 hover:text-white hover:underline"
            >
              {t('gallery.lightbox.full')} ↗
            </a>
          </div>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t('common.next')}
            className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#542C7F] text-[#F8F5AE] transition hover:bg-[#634389]"
          >
            <Crescent className="h-5 w-5 rotate-[206deg]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOrder(index)}
          className="btn-spell text-[14.5px]"
        >
          {t('gallery.lightbox.orderThis')}
        </button>
      </div>
    </div>
  );
}
