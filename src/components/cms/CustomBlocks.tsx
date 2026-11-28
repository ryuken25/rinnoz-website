'use client';

import Image from 'next/image';
import type { BlockPlacement, CmsBlock } from '@/lib/cms/types';
import { CanvasView } from './CanvasView';
import { useContent } from './ContentProvider';

/**
 * Free-form boxes the admin adds between the fixed sections ("Section custom"
 * in /admin). Each placement renders its visible blocks in the saved order.
 * Text is plain text; blank lines start a new paragraph. GIFs are served as
 * uploaded so they keep animating.
 */
export function CustomBlocks({ placement }: { placement: BlockPlacement }) {
  const { blocks } = useContent();
  const list = blocks.filter((b) => b.visible && b.placement === placement);
  if (!list.length) return null;
  return (
    <div className="relative mx-auto flex max-w-[1180px] flex-col gap-6 px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      {list.map((block) => (
        <Block key={block.id} block={block} />
      ))}
    </div>
  );
}

function Paragraphs({ text, className }: { text?: string; className: string }) {
  if (!text?.trim()) return null;
  return (
    <>
      {text
        .trim()
        .split(/\n\s*\n/)
        .map((p, i) => (
          <p key={i} className={className}>
            {p.split('\n').map((line, j, all) => (
              <span key={j}>
                {line}
                {j < all.length - 1 ? <br /> : null}
              </span>
            ))}
          </p>
        ))}
    </>
  );
}

function Cta({ block }: { block: CmsBlock }) {
  if (!block.buttonLabel?.trim() || !block.buttonHref) return null;
  const external = block.buttonHref.startsWith('https://');
  return (
    <a
      href={block.buttonHref}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      className="btn-spell mt-6 inline-flex text-[14.5px]"
    >
      <span aria-hidden="true">✦</span>
      {block.buttonLabel}
    </a>
  );
}

function Text({ block, center }: { block: CmsBlock; center?: boolean }) {
  return (
    <div className={center ? 'mx-auto max-w-[44rem] text-center' : ''}>
      {block.eyebrow ? <p className={`ornament ${center ? 'justify-center' : ''}`}>{block.eyebrow}</p> : null}
      {block.title ? <h2 className="h-display mt-2 text-[clamp(2rem,5vw,3.1rem)] text-ink">{block.title}</h2> : null}
      <div className="mt-4 flex flex-col gap-3">
        <Paragraphs text={block.body} className="text-[15px] leading-[1.75] text-muted sm:text-[16px]" />
      </div>
      <Cta block={block} />
    </div>
  );
}

function Picture({ block, sizes, className }: { block: CmsBlock; sizes: string; className: string }) {
  const img = block.image;
  if (!img) return null;
  return (
    <div className={`relative overflow-hidden rounded-[14px] bg-chipbg ${className}`}>
      <Image src={img.lg} alt={block.title ?? ''} fill sizes={sizes} unoptimized={img.gif} className="object-cover" />
    </div>
  );
}

function Block({ block }: { block: CmsBlock }) {
  if (block.layout === 'canvas') {
    if (!block.canvas?.layers.length) return null;
    return (
      <section data-anim="up" aria-label={block.title || undefined}>
        <CanvasView canvas={block.canvas} className="rounded-[22px]" />
      </section>
    );
  }

  if (block.layout === 'banner') {
    return (
      <section data-anim="up" className="relative isolate min-h-[320px] overflow-hidden rounded-[22px] border border-border sm:min-h-[400px]">
        {block.image ? (
          <Image src={block.image.lg} alt="" fill sizes="(min-width: 1180px) 1100px, 100vw" unoptimized={block.image.gif} className="-z-10 object-cover" />
        ) : null}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/45 to-black/10" />
        <div className="flex min-h-[320px] flex-col justify-end p-6 text-white sm:min-h-[400px] sm:p-10">
          {block.eyebrow ? <p className="text-[12px] font-semibold uppercase tracking-[.2em] text-white/75">{block.eyebrow}</p> : null}
          {block.title ? <h2 className="h-display mt-2 max-w-[18ch] text-[clamp(2rem,5vw,3.4rem)] text-white">{block.title}</h2> : null}
          <div className="mt-3 flex max-w-[40rem] flex-col gap-3">
            <Paragraphs text={block.body} className="text-[15px] leading-[1.7] text-white/80" />
          </div>
          <div>
            <Cta block={block} />
          </div>
        </div>
      </section>
    );
  }

  if (block.layout === 'center') {
    return (
      <section data-anim="up" className="grimoire px-6 py-10 sm:px-10 sm:py-14">
        <Text block={block} center />
        <Picture block={block} sizes="(min-width: 1024px) 900px, 90vw" className="mx-auto mt-8 aspect-[16/9] max-w-[900px]" />
      </section>
    );
  }

  const imageFirst = block.layout === 'image-left';
  return (
    <section data-anim="up" className={`grimoire grid items-center gap-8 p-5 sm:p-8 lg:gap-12 lg:p-10 ${block.image ? "md:grid-cols-2" : ""}`}>
      <Picture block={block} sizes="(min-width: 768px) 45vw, 90vw" className={`aspect-[4/3] ${imageFirst ? '' : 'md:order-last'}`} />
      <Text block={block} />
    </section>
  );
}
