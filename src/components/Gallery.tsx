'use client';

import Image from 'next/image';
import { useState } from 'react';
import { bundledRatio } from '@/content/gallery';
import { useI18n } from '@/i18n/useI18n';
import { useGalleryItems, type GalleryView } from './cms/useGalleryItems';
import { SectionHeading } from './SectionHeading';

type Placed = { item: GalleryView; index: number; ratio: number };
type Row = { lead?: Placed; items: Placed[]; ratio: number };

/** Sum of width/height a desktop row aims for: two landscape covers, or three to four squares. */
const ROW_TARGET = 3;
/** Rows a phone shows before "see everything"; larger screens always show all of them. */
const PHONE_ROWS = 2;

const ratioOf = ({ image }: GalleryView) => image.ratio ?? bundledRatio[image.lg] ?? 4 / 3;
/** Ratio of a stack of pictures that share one width. */
const stacked = (items: Placed[]) => 1 / items.reduce((sum, p) => sum + 1 / p.ratio, 0);

/**
 * Splits the gallery into rows whose pictures share one height, so nothing is
 * cropped. "Unggulan" pieces lead their own row, large, with the next two
 * pieces stacked beside them.
 */
function toRows(items: GalleryView[]): Row[] {
  const rows: Row[] = [];
  const queue = items.map((item, index) => ({ item, index, ratio: ratioOf(item) }));
  let row: Placed[] = [];
  const flush = () => {
    if (row.length) rows.push({ items: row, ratio: row.reduce((s, p) => s + p.ratio, 0) });
    row = [];
  };
  while (queue.length) {
    const next = queue.shift()!;
    if (next.item.featured) {
      flush();
      const side: Placed[] = [];
      while (side.length < 2 && queue.length && !queue[0].item.featured) side.push(queue.shift()!);
      rows.push({ lead: next, items: side, ratio: next.ratio + (side.length ? stacked(side) : 0) });
      continue;
    }
    row.push(next);
    if (row.reduce((s, p) => s + p.ratio, 0) >= ROW_TARGET) flush();
  }
  flush();
  return rows;
}

type Props = {
  /** Opens the lightbox on the artwork at `index`; the parent owns the overlay. */
  onOpenLightbox: (index: number) => void;
};

export function Gallery({ onOpenLightbox }: Props) {
  const { t } = useI18n();
  const items = useGalleryItems();
  const rows = toRows(items);
  const [all, setAll] = useState(false);

  const art = ({ item, index, ratio }: Placed, large: boolean, fill = false) => (
    <button
      type="button"
      onClick={() => onOpenLightbox(index)}
      className={`art-item flex w-full flex-col text-left ${fill ? 'md:flex-1' : ''}`}
    >
      <span className={`art ${fill ? 'md:!aspect-auto md:flex-1' : ''}`} style={{ aspectRatio: ratio }}>
        <picture>
          {/* The optimizer is off, so phones are pointed at the small file by hand. */}
          {large ? <source media="(max-width: 767px)" srcSet={item.image.sm} /> : null}
          <Image
            src={large ? item.image.lg : item.image.sm}
            alt=""
            fill
            unoptimized={item.image.gif}
            loading="lazy"
            sizes={large ? '(min-width: 768px) 55vw, 100vw' : '(min-width: 768px) 40vw, 100vw'}
            className="object-cover"
          />
        </picture>
      </span>
      <span className="block pt-2.5">
        <span className="art-title block text-[1.02rem] font-semibold leading-tight text-ink transition-colors duration-150">{item.title}</span>
        {item.meta && <span className="mt-0.5 block text-[.93rem] leading-snug text-muted">{item.meta}</span>}
      </span>
    </button>
  );

  /** Squarish sheets sit two by two on phones; landscape pieces get the full width. */
  const phoneBasis = (p: Placed) => (p.ratio <= 1.25 ? 'basis-0 max-md:basis-[calc(50%-.5rem)]' : 'basis-0 max-md:basis-full');

  return (
    <section id="gallery" className="band sect">
      <div className="wrap">
        <SectionHeading eyebrow={t('gallery.eyebrow')} title={t('gallery.title')} intro={t('gallery.intro')} />

        <div className="mt-12 flex flex-col gap-y-8 lg:mt-16 lg:gap-y-10">
          {rows.map((row, r) => (
            <div
              key={(row.lead ?? row.items[0]).item.id}
              data-anim="up"
              className={`${r >= PHONE_ROWS && !all ? 'max-md:hidden' : ''} flex flex-wrap gap-x-4 gap-y-8 md:w-[var(--w)] md:flex-nowrap lg:gap-x-6`}
              // A short last row keeps the scale of the others instead of blowing up.
              style={{ '--w': `${Math.min(100, (row.ratio / ROW_TARGET) * (row.lead ? 200 : 118))}%` } as React.CSSProperties}
            >
              {row.lead ? (
                <>
                  <div className="basis-0 max-md:basis-full" style={{ flexGrow: row.lead.ratio }}>
                    {art(row.lead, true)}
                  </div>
                  {row.items.length ? (
                    <div className="flex basis-0 flex-col gap-y-8 max-md:basis-full md:gap-y-6" style={{ flexGrow: stacked(row.items) }}>
                      {row.items.map((p) => (
                        <div key={p.item.id} className="flex md:flex-1">
                          {art(p, false, true)}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : (
                row.items.map((p) => (
                  <div key={p.item.id} className={phoneBasis(p)} style={{ flexGrow: p.ratio }}>
                    {art(p, false)}
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
        {rows.length > PHONE_ROWS && !all ? (
          <button type="button" onClick={() => setAll(true)} className="btn-quiet mt-8 w-full md:hidden">
            {t('gallery.more', { total: items.length })}
          </button>
        ) : null}
      </div>
    </section>
  );
}
