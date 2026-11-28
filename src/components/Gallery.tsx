'use client';

import Image from 'next/image';
import { useGalleryItems } from './cms/useGalleryItems';
import { useI18n } from '@/i18n/useI18n';
import { SectionHeading } from './SectionHeading';

/**
 * Featured pieces are 2×2. The rest are single cells, except that the last few
 * are widened just enough to close the final row, so any mix of featured and
 * regular items lands with no holes: on phones (2 columns) and md+ (4 columns).
 */
function spans(featured: boolean[]): string[] {
  const regular = featured.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0);
  const cells = featured.length * 1 + featured.filter(Boolean).length * 3;
  const md = (4 - (cells % 4)) % 4;
  const sm = regular.length % 2;
  return featured.map((f, i) => {
    if (f) return 'col-span-2 row-span-2';
    const fromEnd = regular.length - 1 - regular.indexOf(i);
    const cls: string[] = [];
    if (sm && fromEnd === 0) cls.push('max-md:col-span-2');
    if (fromEnd < md) cls.push('md:col-span-2');
    return cls.join(' ');
  });
}

type Props = {
  /** Opens the lightbox on the artwork at `index`; the parent owns the overlay. */
  onOpenLightbox: (index: number) => void;
};

export function Gallery({ onOpenLightbox }: Props) {
  const { t } = useI18n();
  const items = useGalleryItems();
  const layout = spans(items.map((i) => i.featured));

  return (
    <section id="gallery" className="relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <SectionHeading eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} intro={t('gallery.intro')} />

      <div
        data-anim="stagger"
        className="mt-10 grid grid-flow-dense auto-rows-[44vw] grid-cols-2 gap-2.5 sm:auto-rows-[210px] md:grid-cols-4 md:gap-3.5 lg:mt-14 lg:auto-rows-[230px]"
      >
        {items.map((item, i) => {
          const { title, meta } = item;
          return (
            // GSAP owns this wrapper's transform (direct child of the stagger);
            // hover motion lives on the inner `.tile`.
            <div key={item.id} className={layout[i]}>
              <button
                type="button"
                onClick={() => onOpenLightbox(i)}
                className="tile h-full w-full cursor-zoom-in"
                aria-label={meta ? `${title}. ${meta}` : title}
              >
                <Image
                  src={item.featured ? item.image.lg : item.image.sm}
                  alt=""
                  fill
                  loading={i < 3 ? 'eager' : 'lazy'}
                  sizes={item.featured ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
                  className="object-cover"
                />
                <span className="tile-cap">
                  <span className="block font-display text-[19px] font-semibold leading-tight">{title}</span>
                  {meta && <span className="mt-0.5 block text-[11.5px] text-white/70">{meta}</span>}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
