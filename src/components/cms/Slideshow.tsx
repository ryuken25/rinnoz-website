'use client';

import Image from 'next/image';
import { Crescent } from '../Crescent';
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
  pauseLabel?: string;
  playLabel?: string;
};

/**
 * Cross-fading slideshow used for the tier previews (pricing card and order
 * form). Loops forever, advancing every 5 s; pressing prev/next or a dot
 * restarts the countdown, so a visitor who is looking at one image gets a full
 * 5 s on it. The pause button (WCAG 2.2.2) and reduced motion stop autoplay, and
 * it rests while off screen. Only the current picture and the next one are
 * fetched, so a phone never downloads slides nobody reaches. Swipe on touch screens.
 */
export function Slideshow({ images, alt, intervalMs = 5000, sizes = '400px', className = '', prevLabel = 'Previous', nextLabel = 'Next', pauseLabel = 'Pause', playLabel = 'Play' }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const count = images.length;
  const key = images.map((i) => i.sm).join('|');

  // New set of images (another tier): start from the first.
  useEffect(() => {
    setIndex(0);
    setSeen(new Set([0]));
  }, [key]);

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);

  // Fetch the current slide and the one after it, once the slideshow is on screen.
  useEffect(() => {
    if (visible) setSeen((prev) => new Set(prev).add(index).add((index + 1) % Math.max(1, count)));
  }, [visible, index, count]);

  const go = useCallback((d: number) => setIndex((i) => (i + d + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused || reduced || !visible) return;
    const id = window.setInterval(() => {
      if (!document.hidden) go(1);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [count, intervalMs, go, index, paused, reduced, visible]);

  if (!count) return null;

  return (
    <div
      ref={root}
      role="group"
      aria-label={alt}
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
      {images.map((img, i) => (i === index || seen.has(i)) && (
        <Image
          key={`${img.sm}-${i}`}
          src={img.gif ? img.lg : img.sm}
          alt={i === index ? alt : ''}
          aria-hidden={i === index ? undefined : true}
          fill
          sizes={sizes}
          unoptimized={img.gif}
          loading="lazy"
          className={`object-cover transition-opacity duration-700 ${i === index ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}

      {count > 1 ? (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={prevLabel}
            className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-[#260F41] text-[#F8F5AE] transition hover:bg-[#542C7F] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          >
            <Crescent className="h-[18px] w-[18px] rotate-[26deg]" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={nextLabel}
            className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-[#260F41] text-[#F8F5AE] transition hover:bg-[#542C7F] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          >
            <Crescent className="h-[18px] w-[18px] rotate-[206deg]" />
          </button>
          {reduced ? null : (
            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              aria-label={paused ? playLabel : pauseLabel}
              className="absolute bottom-1 right-2 grid h-9 w-9 place-items-center rounded-full bg-[#260F41] text-[#F8F5AE] transition hover:bg-[#542C7F] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor">
                {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}
              </svg>
            </button>
          )}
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
                  className={`block h-3 w-3 rounded-full border-2 border-[#F8F5AE] shadow-[0_0_0_1.5px_#260F41] ${i === index ? 'bg-[#F8F5AE]' : 'bg-[#260F41] group-hover/dot:bg-[#542C7F]'}`}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
