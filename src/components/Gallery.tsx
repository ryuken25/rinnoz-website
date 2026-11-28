'use client';

import Image from 'next/image';
import { gallery } from '@/content/gallery';
import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';

/** Paired to `gallery` **by index** — see the note in `content/gallery.ts`. */
type GalleryCopy = { title: string; meta: string };

/**
 * Bento layout, one class per index. On md+ the cells add up to exactly 4×4 so
 * there are no holes; on phones everything is a square except the first piece.
 */
const SPANS = [
  'col-span-2 md:row-span-2',
  '',
  '',
  'md:row-span-2',
  '',
  '',
  '',
  '',
  '',
  'md:col-span-2',
  '',
];

type Props = {
  /** Opens the lightbox on the artwork at `index`; the parent owns the overlay. */
  onOpenLightbox: (index: number) => void;
};

export function Gallery({ onOpenLightbox }: Props) {
  const { t, ta } = useI18n();
  const copy = ta<GalleryCopy>('gallery.items');

  return (
    <section id="gallery" className="relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <SectionHeading eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} intro={t('gallery.intro')} />

      <div
        data-anim="stagger"
        className="mt-10 grid grid-flow-dense auto-rows-[44vw] grid-cols-2 gap-2.5 sm:auto-rows-[210px] md:grid-cols-4 md:gap-3.5 lg:mt-14 lg:auto-rows-[230px]"
      >
        {gallery.map((item, i) => {
          const title = copy[i]?.title ?? t('gallery.title');
          const meta = copy[i]?.meta ?? '';
          return (
            // GSAP owns this wrapper's transform (direct child of the stagger);
            // hover motion lives on the inner `.tile`.
            <div key={item.id} className={SPANS[i] ?? ''}>
              <button
                type="button"
                onClick={() => onOpenLightbox(i)}
                className="tile h-full w-full cursor-zoom-in"
                aria-label={`${title}. ${meta}`}
              >
                <Image
                  src={item.thumb}
                  alt=""
                  fill
                  loading={i < 3 ? 'eager' : 'lazy'}
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover"
                />
                <span className="tile-cap">
                  <span className="block font-display text-[19px] font-semibold leading-tight">{title}</span>
                  <span className="mt-0.5 block text-[11.5px] text-white/70">{meta}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
