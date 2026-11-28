import { z } from 'zod';
import { avatarImage, gallery as staticGallery, heroImage, heroImageSmall, profileImage } from '@/content/gallery';
import { COMPLEX_BACKGROUND, pricing as staticPricing, type CropKey, type RateTable, type StyleKey } from '@/content/pricing';
import { socials as staticSocials } from '@/content/socials';
import { dictionaries } from '@/i18n/dictionaries';

/**
 * Everything the admin can change, as one JSON document per section.
 *
 * Shared by the server (store, API validation) and the client (public site via
 * `ContentProvider`, admin dashboard), so it must stay free of server-only
 * imports. Defaults are built from the static `src/content/*` files, which is
 * also what the site renders when the database is not configured or down.
 */

/** Paths are either `/rinnozuki/...` (bundled) or `/media/<key>` (uploaded to Vercel Blob or R2). */
const path = z
  .string()
  .max(500)
  .regex(/^\/(rinnozuki|media)\/[A-Za-z0-9._\-/]+$/, 'Path gambar tidak valid');

export const imageSchema = z.object({
  sm: path,
  lg: path,
  /** Link for "open full size". Falls back to `lg`. */
  original: path.optional(),
  /** Animated GIF: rendered unoptimised and never cropped. */
  gif: z.boolean().optional(),
});
export type CmsImage = z.infer<typeof imageSchema>;

const text = (max: number) => z.string().trim().max(max);

export const galleryItemSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,64}$/),
  image: imageSchema,
  title: text(80).min(1),
  /** Optional caption. Empty means "use the built-in translated caption", if any. */
  desc: text(200).optional(),
  /** Index into the dictionary's `gallery.items` for built-in pieces. */
  copyIndex: z.number().int().min(0).max(50).optional(),
  featured: z.boolean(),
});
export type CmsGalleryItem = z.infer<typeof galleryItemSchema>;

const CROPS = ['Headshot', 'Half Body', 'Full Body', 'Bust Up'] as const;
const money = z.number({ error: 'Harga harus angka' }).int('Harga harus bilangan bulat').min(0, 'Harga tidak boleh minus').max(100000, 'Harga terlalu besar');

export const tierSchema = z.object({
  type: z.enum(CROPS),
  usd: money,
  idrK: money,
  /** Optional override of the translated tier blurb. */
  desc: text(120).optional(),
  /** Slideshow images for this tier, first one is the cover. */
  images: z.array(imageSchema).min(1).max(12),
});
export type CmsTier = z.infer<typeof tierSchema>;

export const pricingSchema = z.object({
  Chibi: z.array(tierSchema).length(3),
  Anime: z.array(tierSchema).length(3),
  complexBackground: z.object({ usd: money, idrK: money }),
});
export type CmsPricing = z.infer<typeof pricingSchema>;

/** Slots between the fixed sections, in page order (see `src/app/page.tsx`). */
export const BLOCK_PLACEMENTS = [
  'top',
  'afterHero',
  'afterGallery',
  'afterTerms',
  'afterPricing',
  'afterProcess',
  'afterFaq',
  'afterOrder',
  'beforeSocials',
  'bottom',
] as const;
export type BlockPlacement = (typeof BLOCK_PLACEMENTS)[number];

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Warna harus format #rrggbb');
const pct = (min: number, max: number) => z.number().finite().min(min).max(max);

/**
 * One layer on a free-form canvas. Geometry is in percent of the artboard
 * (x/y = top-left corner, w/h = size), so the canvas scales with the screen
 * like a picture; text size is a percent of the artboard width and renders
 * in `cqw`. Array order is paint order: the last layer is on top.
 */
export const layerSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,64}$/),
  type: z.enum(['image', 'text', 'shape']),
  name: text(40).optional(),
  x: pct(-100, 200),
  y: pct(-100, 200),
  w: pct(0.5, 300),
  h: pct(0.5, 300),
  rot: pct(-180, 180),
  opacity: pct(0, 1),
  hidden: z.boolean().optional(),
  locked: z.boolean().optional(),
  blend: z.enum(['normal', 'multiply', 'screen', 'overlay', 'soft-light']).optional(),
  shadow: z.boolean().optional(),
  // image
  image: imageSchema.optional(),
  fit: z.enum(['cover', 'contain']).optional(),
  // text
  text: text(600).optional(),
  font: z.enum(['serif', 'sans']).optional(),
  size: pct(0.5, 30).optional(),
  weight: z.union([z.literal(400), z.literal(600), z.literal(700)]).optional(),
  italic: z.boolean().optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  color: hex.optional(),
  // shape (and image corner rounding)
  shape: z.enum(['rect', 'ellipse']).optional(),
  fill: hex.optional(),
  radius: pct(0, 50).optional(),
});
export type CmsLayer = z.infer<typeof layerSchema>;

export const canvasSchema = z.object({
  /** width / height of the artboard. */
  aspect: pct(0.4, 4),
  /** Artboard background; transparent when unset. On phones the whole artboard scales down proportionally. */
  bg: hex.optional(),
  layers: z.array(layerSchema).max(40),
});
export type CmsCanvas = z.infer<typeof canvasSchema>;

export const blockSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,64}$/),
  visible: z.boolean(),
  placement: z.enum(BLOCK_PLACEMENTS),
  layout: z.enum(['image-left', 'image-right', 'center', 'banner', 'canvas']),
  canvas: canvasSchema.optional(),
  eyebrow: text(60).optional(),
  title: text(120).optional(),
  body: text(2000).optional(),
  image: imageSchema.optional(),
  buttonLabel: text(40).optional(),
  buttonHref: z
    .string()
    .trim()
    .max(300)
    .regex(/^(https:\/\/|#|mailto:)/, 'Link harus diawali https://, # atau mailto:')
    .optional()
    .or(z.literal('')),
});
export type CmsBlock = z.infer<typeof blockSchema>;

/** Contact links (the "Kontak" cards and the footer icons). */
export const SOCIAL_ICONS = ['instagram', 'x', 'discord', 'vgen', 'fiverr', 'sociabuzz', 'youtube', 'tiktok', 'twitch', 'carrd', 'paypal'] as const;
export const socialSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,64}$/),
  label: text(40).min(1, 'Nama platform wajib diisi'),
  handle: text(80),
  href: z.string().trim().max(300).regex(/^(https:\/\/|mailto:)/, 'Link harus diawali https:// atau mailto:'),
  icon: z.enum(SOCIAL_ICONS).optional(),
});
export type CmsSocial = z.infer<typeof socialSchema>;

/**
 * Site copy the admin can rewrite ("Teks situs"). Each entry overrides one
 * dictionary key, per language; `jp` falls back to the English override.
 * Empty or missing = the bundled text from `dictionaries.ts`.
 *
 * Every prose key in the dictionary is editable except the two that other tabs
 * own (`gallery.items` via Galeri, `pricing.tiers` via Price list). The shape of
 * each override has to match the bundled value: a string stays a string, a list
 * of strings stays one, a list of objects keeps the same fields.
 */
export type CopyFieldKind = { kind: 'text' } | { kind: 'list' } | { kind: 'items'; fields: string[] };
export type CopyField = { key: string } & CopyFieldKind;

const COPY_EXCLUDED = new Set(['gallery.items', 'pricing.tiers']);

function walkCopy(node: unknown, prefix: string, out: CopyField[]) {
  if (COPY_EXCLUDED.has(prefix)) return;
  if (typeof node === 'string') {
    out.push({ key: prefix, kind: 'text' });
  } else if (Array.isArray(node)) {
    if (node.every((x) => typeof x === 'string')) out.push({ key: prefix, kind: 'list' });
    else if (node.every((x) => x && typeof x === 'object' && !Array.isArray(x))) {
      out.push({ key: prefix, kind: 'items', fields: Object.keys(node[0] as object) });
    }
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) walkCopy(v, prefix ? `${prefix}.${k}` : k, out);
  }
}

/** Every editable key, in dictionary order (which is also page order). */
export const COPY_FIELDS: CopyField[] = (() => {
  const out: CopyField[] = [];
  walkCopy(dictionaries.en, '', out);
  return out;
})();
export type CopyKey = string;
export const COPY_KEYS = COPY_FIELDS.map((f) => f.key);

const copyText = text(1500);
const copyValue = (f: CopyField): z.ZodTypeAny =>
  f.kind === 'text'
    ? copyText
    : f.kind === 'list'
      ? z.array(text(600)).max(30)
      : z.array(z.object(Object.fromEntries(f.fields.map((k) => [k, text(1500)])))).max(30);
const perLang = <T extends z.ZodTypeAny>(t: T) => z.object({ id: t.optional(), en: t.optional() });
export const copySchema = z.object(Object.fromEntries(COPY_FIELDS.map((f) => [f.key, perLang(copyValue(f)).optional()]))) as unknown as z.ZodType<CmsCopy>;
export type CmsCopy = Partial<Record<string, { id?: unknown; en?: unknown }>>;

/**
 * The built-in sections below the hero, in the order the admin chose ("Urutan
 * section"). The hero always stays first. Each section carries its own slot for
 * custom blocks right after it (`after*` placements), so blocks move with it.
 */
export const SECTION_IDS = ['gallery', 'terms', 'pricing', 'process', 'faq', 'order', 'socials'] as const;
export type SectionId = (typeof SECTION_IDS)[number];
export const layoutSchema = z.object({
  order: z
    .array(z.enum(SECTION_IDS))
    .length(SECTION_IDS.length)
    .refine((o) => new Set(o).size === SECTION_IDS.length, 'Setiap section harus muncul tepat satu kali'),
});
export type CmsLayout = z.infer<typeof layoutSchema>;

/** Pop-up shown when the site opens, switched on and written from /admin. */
export const announcementSchema = z.object({
  enabled: z.boolean(),
  title: text(120).optional(),
  body: text(1500).optional(),
  image: imageSchema.optional(),
  buttonLabel: text(40).optional(),
  buttonHref: blockSchema.shape.buttonHref,
  /** `always`: every visit. `once`: until the visitor closes it (shown again when the text changes). */
  frequency: z.enum(['always', 'once']),
});
export type CmsAnnouncement = z.infer<typeof announcementSchema>;

export const contentSchema = z.object({
  hero: z.object({ image: imageSchema }),
  profile: z.object({ image: imageSchema }),
  gallery: z.array(galleryItemSchema).max(60),
  pricing: pricingSchema,
  blocks: z.array(blockSchema).max(30),
  announcement: announcementSchema,
  socials: z.array(socialSchema).max(24),
  copy: copySchema,
  layout: layoutSchema,
});
export type SiteContent = z.infer<typeof contentSchema>;
export type ContentSection = keyof SiteContent;
export const CONTENT_SECTIONS = Object.keys(contentSchema.shape) as ContentSection[];

const titles = ['Dry Flower', 'Night Song', 'IRIS OUT', 'Winter Present', 'Halloween Shadow', 'Soft Catgirl', 'Commission Sheet', 'Chibi & Anime', 'Sticker & Emote', 'Chibi & Illustration', 'Anime Portrait'];

export function defaultContent(): SiteContent {
  const img = (i: number): CmsImage => ({ sm: staticGallery[i].thumb, lg: staticGallery[i].src, original: staticGallery[i].original });
  const tier = (style: StyleKey, i: number, gi: number[]): CmsTier => {
    const t = staticPricing[style][i];
    return { type: t.type, usd: t.usd, idrK: t.idrK, images: gi.map(img) };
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
      Chibi: [tier('Chibi', 0, [3, 8]), tier('Chibi', 1, [3, 7]), tier('Chibi', 2, [2])],
      Anime: [tier('Anime', 0, [5, 10]), tier('Anime', 1, [0, 4]), tier('Anime', 2, [1])],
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
