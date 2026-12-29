import { avatarImage, gallery as staticGallery, heroImage, heroImageSmall, profileImage } from '@/content/gallery';
import { COMPLEX_BACKGROUND, pricing as staticPricing, type CropKey, type RateTable, type StyleKey } from '@/content/pricing';
import { socials as staticSocials } from '@/content/socials';
import type { CmsImage, CmsPricing, CmsTier, SiteContent } from './types';

/**
 * The parts of the CMS model the public page needs at runtime: bundled
 * defaults, price helpers, section ids. Kept apart from `types.ts` so visitors
 * do not download zod; only import types from there in public components.
 */

/** Built-in sections below the hero, in default order. */
export const SECTION_IDS = ['gallery', 'terms', 'pricing', 'process', 'faq', 'order', 'socials'] as const;

const titles = ['Dry Flower', 'Night Song', 'IRIS OUT', 'Winter Present', 'Halloween Shadow', 'Soft Catgirl', 'Commission Sheet', 'Chibi & Anime', 'Sticker & Emote', 'Chibi & Illustration', 'Anime Portrait'];

export function defaultContent(): SiteContent {
  const img = (i: number): CmsImage => ({ sm: staticGallery[i].thumb, lg: staticGallery[i].src, original: staticGallery[i].original });
  const tier = (style: StyleKey, i: number): CmsTier => {
    const t = staticPricing[style][i];
    return { type: t.type, usd: t.usd, idrK: t.idrK, images: t.images.map((src) => ({ sm: src, lg: src.replace(/-sm\.webp$/, '-lg.webp') })) };
  };
  return {
    hero: { image: { sm: heroImageSmall, lg: heroImage } },
    profile: { image: { sm: profileImage, lg: avatarImage } },
    gallery: staticGallery.map((g, i) => ({
      id: g.id,
      image: img(i),
      title: titles[i] ?? g.id,
      copyIndex: i,
      featured: i === 0,
    })),
    pricing: {
      Chibi: [tier('Chibi', 0), tier('Chibi', 1), tier('Chibi', 2)],
      Anime: [tier('Anime', 0), tier('Anime', 1), tier('Anime', 2)],
      complexBackground: { ...COMPLEX_BACKGROUND },
    },
    blocks: [],
    announcement: { enabled: false, title: '', body: '', frequency: 'always' },
    socials: staticSocials.map((x) => ({
      id: x.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      label: x.label,
      handle: x.handle,
      href: x.href,
      icon: x.icon,
    })),
    copy: {},
    layout: { order: [...SECTION_IDS] },
  };
}

/** The CMS price list in the shape `estimate()` expects. */
export function ratesFrom(p: CmsPricing): RateTable {
  return {
    tiers: { Chibi: p.Chibi.map((t) => ({ type: t.type as CropKey, usd: t.usd, idrK: t.idrK })), Anime: p.Anime.map((t) => ({ type: t.type as CropKey, usd: t.usd, idrK: t.idrK })) },
    complexBackground: p.complexBackground,
  };
}

export const usdLabel = (n: number) => `$${n}`;
export const idrLabel = (k: number) => `IDR ${k}k`;
