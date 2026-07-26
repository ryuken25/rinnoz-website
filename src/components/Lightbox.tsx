'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef } from 'react';
import { gallery } from '@/content/gallery';
import { useI18n } from '@/i18n/useI18n';

/** Paired to `gallery` **by index** — see the note in `content/gallery.ts`. */
type GalleryCopy = { title: string; meta: string };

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
  const { t, ta } = useI18n();
  const copy = ta<GalleryCopy>('gallery.items');
  const panelRef = useRef<HTMLDivElement>(null);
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
  const title = copy[index]?.title ?? t('gallery.title');
  const meta = copy[index]?.meta ?? '';

  return (
    <div
      // The scrim stays dark in both themes, so the controls on top of it are
      // deliberately hard-coded white rather than themed.
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(12,10,20,.82)] p-4 backdrop-blur-md sm:p-8 md:p-12"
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
        className="relative my-auto flex w-full max-w-[720px] flex-col items-center gap-3.5 outline-none"
      >
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-xs text-white/60">
            {t('gallery.lightbox.counter', { current: index + 1, total })}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-pill px-2 py-1 text-[13px] text-white/70 transition hover:text-white"
          >
            {t('gallery.lightbox.close')} ✕
          </button>
        </div>

        <div className="relative h-[min(380px,52vh)] w-full md:h-[min(620px,66vh)]">
          <Image
            src={item.src}
            alt={title}
            fill
            sizes="(min-width: 768px) 720px, 100vw"
            className="rounded-[14px] object-contain"
            priority
          />
        </div>

        <div className="flex w-full items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t('common.prev')}
            className="flex h-10 w-10 flex-none items-center justify-center rounded-pill border border-white/20 bg-white/10 text-base text-white transition hover:bg-white/20"
          >
            <span aria-hidden="true">←</span>
          </button>
          <div className="min-w-0 text-center">
            <p className="text-[14.5px] font-bold text-white">{title}</p>
            {meta && <p className="mt-0.5 text-xs text-white/60">{meta}</p>}
          </div>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t('common.next')}
            className="flex h-10 w-10 flex-none items-center justify-center rounded-pill border border-white/20 bg-white/10 text-base text-white transition hover:bg-white/20"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOrder(index)}
          className="rounded-pill bg-btn px-6 py-3 text-[14.5px] font-bold text-white shadow-shad-sm transition hover:-translate-y-0.5"
        >
          {t('gallery.lightbox.orderThis')}
        </button>
      </div>
    </div>
  );
}
