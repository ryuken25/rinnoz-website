'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CmsImage } from '@/lib/cms/types';

type Props = {
  images: readonly CmsImage[];
  alt: string;
  /** Auto-advance interval. Skips ticks while the tab is hidden. */
  intervalMs?: number;
  sizes?: string;
  className?: string;
  prevLabel?: string;
  nextLabel?: string;
};

/**
 * Cross-fading slideshow used for the tier previews (pricing card and order
 * form). Loops forever, advancing every 5 s; pressing prev/next or a dot
 * restarts the countdown, so a visitor who is looking at one image gets a full
 * 5 s on it. Reduced motion turns autoplay off. Swipe on touch screens.
 */
export function Slideshow({ images, alt, intervalMs = 5000, sizes = '400px', className = '', prevLabel = 'Previous', nextLabel = 'Next' }: Props) {
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const count = images.length;
  const key = images.map((i) => i.sm).join('|');

  // New set of images (another tier): start from the first.
  useEffect(() => setIndex(0), [key]);

  const go = useCallback((d: number) => setIndex((i) => (i + d + count) % count), [count]);

  useEffect(() => {
    if (count < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      if (!document.hidden) go(1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [count, intervalMs, go, index]);

  if (!count) return null;

  return (
    <div
      className={`group relative overflow-hidden bg-chipbg ${className}`}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        const end = e.changedTouches[0]?.clientX;
        if (start !== null && end !== undefined && Math.abs(end - start) > 40) go(end < start ? 1 : -1);
      }}
      aria-roledescription="carousel"
    >
      {images.map((img, i) => (
        <Image
          key={`${img.sm}-${i}`}
          src={img.gif ? img.lg : img.sm}
          alt={i === index ? alt : ''}
          aria-hidden={i === index ? undefined : true}
          fill
          sizes={sizes}
          unoptimized={img.gif}
          loading={i === 0 ? 'eager' : 'lazy'}
          className={`object-cover transition-opacity duration-700 ${i === index ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}

      {count > 1 ? (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={prevLabel}
            className="absolute left-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/65 text-white transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={nextLabel}
            className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/65 text-white transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          >
            <span aria-hidden="true">→</span>
          </button>
          <div className="absolute inset-x-0 bottom-0 flex justify-center">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${i + 1} / ${count}`}
                aria-current={i === index ? 'true' : undefined}
                className="group/dot grid h-8 w-7 place-items-center max-md:h-11 max-md:!min-w-[28px]"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 w-2 rounded-full shadow-[0_0_0_1.5px_rgba(0,0,0,.45)] ${i === index ? 'bg-white' : 'bg-white/45 group-hover/dot:bg-white/80'}`}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
