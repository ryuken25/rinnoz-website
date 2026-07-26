'use client';

import Image from 'next/image';
import { gallery } from '@/content/gallery';
import { useI18n } from '@/i18n/useI18n';

/** Paired to `gallery` **by index** — see the note in `content/gallery.ts`. */
type GalleryCopy = { title: string; meta: string };

type Props = {
  /**
   * Opens the lightbox on the artwork at `index`. The parent owns the open
   * index so the overlay can live at the top of the tree, above the navbar.
   */
  onOpenLightbox: (index: number) => void;
};

export function Gallery({ onOpenLightbox }: Props) {
  const { t, ta } = useI18n();
  const copy = ta<GalleryCopy>('gallery.items');

  return (
    <section
      id="gallery"
      className="mx-auto max-w-[1120px] border-t border-divider px-5 py-9 sm:px-8 md:py-16 lg:px-20"
    >
      <div data-anim="up">
        <p className="text-[11.5px] font-bold uppercase tracking-[.12em] text-accent md:text-xs">
          {t('gallery.eyebrow')}
        </p>
        <h2 className="mt-2 text-[22px] font-bold tracking-[-0.01em] text-ink md:text-[28px]">
          {t('gallery.title')}
        </h2>
        <p className="mt-1 text-[13.5px] text-muted md:text-[15px]">{t('gallery.intro')}</p>
      </div>

      <div
        data-anim="stagger"
        className="mt-[18px] grid grid-cols-2 gap-2.5 md:mt-[26px] md:grid-cols-3 md:gap-3.5"
      >
        {gallery.map((item, i) => {
          // `ta` falls back to the `en` tree, so this only bites if a key is
          // dropped from both — degrade to the section title rather than a slug.
          const title = copy[i]?.title ?? t('gallery.title');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenLightbox(i)}
              // The reveal tween owns this element's transform (it is a direct
              // child of [data-anim="stagger"]), so hover motion lives on the
              // inner frame instead — inline GSAP styles would win otherwise.
              className="group block w-full cursor-zoom-in rounded-xl"
            >
              <span className="relative block aspect-square overflow-hidden rounded-xl border border-border transition duration-300 group-hover:-translate-y-1 group-hover:scale-[1.015] group-hover:border-accent group-hover:shadow-[0_16px_36px_rgba(120,90,230,.28)]">
                <Image
                  src={item.src}
                  alt={title}
                  fill
                  sizes="(min-width: 768px) 320px, 45vw"
                  className="object-cover"
                />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
