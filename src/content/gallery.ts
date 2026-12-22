/**
 * Gallery artwork, in display order. Prose (title / meta) lives in the i18n
 * dictionary under `gallery.items` and is paired to this list **by index** —
 * reorder one and you must reorder the other.
 *
 * Paths are local to `public/`. Never point these at the deployed origin: the
 * site must render correctly from any host, including local dev.
 */
export type GalleryItem = {
  /** Large WebP (≤1800px wide) for the lightbox. Path under `public/`. */
  src: string;
  /** Small WebP (≤720px wide) for grid tiles and previews. */
  thumb: string;
  /** Untouched original upload, linked from the lightbox for full resolution. */
  original: string;
  /** Stable key for React lists and lightbox deep links. */
  id: string;
};

/**
 * `images.unoptimized` is on (see CLAUDE.md), so nothing resizes at request
 * time. The WebP variants under `/rinnozuki/opt/` are generated once from the
 * originals instead — the originals are 0.3–2 MB each, the thumbs 20–100 KB.
 */
const opt = (id: string, original: string): GalleryItem => {
  const base = original.split('/').pop()!.replace(/\.jpg$/, '');
  return {
    id,
    original,
    src: `/rinnozuki/opt/${base}-lg.webp`,
    thumb: `/rinnozuki/opt/${base}-sm.webp`,
  };
};

/**
 * Indices 0–5 are referenced by `content/pricing.ts` for the tier previews —
 * append new pieces at the end rather than reordering.
 */
export const gallery: readonly GalleryItem[] = [
  opt('dry-flower', '/rinnozuki/social/x/x-2064794850671968291-1.jpg'),
  opt('night-song', '/rinnozuki/social/x/x-2024098733991039299-1.jpg'),
  opt('iris-out', '/rinnozuki/social/x/x-2017652733084635532-1.jpg'),
  opt('winter-present', '/rinnozuki/social/x/x-2003998581175603589-1.jpg'),
  opt('halloween-shadow', '/rinnozuki/social/x/x-1984891587219112059-1.jpg'),
  opt('soft-catgirl', '/rinnozuki/social/x/x-1949451538193416264-1.jpg'),
  opt('commission-sheet', '/rinnozuki/portfolio/artwork-01.jpg'),
  opt('chibi-anime-sheet', '/rinnozuki/portfolio/artwork-02.jpg'),
  opt('sticker-emote', '/rinnozuki/portfolio/artwork-05.jpg'),
  opt('mixed-sheet', '/rinnozuki/portfolio/artwork-03.jpg'),
  opt('portrait-sheet', '/rinnozuki/portfolio/artwork-04.jpg'),
] as const;

export const heroImage = '/rinnozuki/opt/x-1962047085425139989-1-lg.webp';
export const heroImageSmall = '/rinnozuki/opt/x-1962047085425139989-1-sm.webp';
/** Square crop of the same piece for the phone hero (a third of the bytes of `heroImage`). */
export const heroImageSquare = '/rinnozuki/opt/x-1962047085425139989-1-sq.webp';
export const avatarImage = '/rinnozuki/opt/rinnozuki-avatar-sm.webp';
/** Avatar from the rinnozuki.carrd.co profile page. */
export const profileImage = '/rinnozuki/avatar/rinnozuki-profile.webp';
export const priceSheetImage = '/rinnozuki/pricing/rinnozuki-price-list.jpg';

/** Width / height of the bundled pieces, so the gallery can lay them out uncropped before they load. */
export const bundledRatio: Readonly<Record<string, number>> = {
  '/rinnozuki/opt/artwork-01-lg.webp': 1.173,
  '/rinnozuki/opt/artwork-02-lg.webp': 1.0,
  '/rinnozuki/opt/artwork-03-lg.webp': 1.0,
  '/rinnozuki/opt/artwork-04-lg.webp': 1.0,
  '/rinnozuki/opt/artwork-05-lg.webp': 1.0,
  '/rinnozuki/opt/x-1949451538193416264-1-lg.webp': 1.11,
  '/rinnozuki/opt/x-1962047085425139989-1-lg.webp': 1.777,
  '/rinnozuki/opt/x-1984891587219112059-1-lg.webp': 1.777,
  '/rinnozuki/opt/x-2003998581175603589-1-lg.webp': 1.777,
  '/rinnozuki/opt/x-2017652733084635532-1-lg.webp': 1.333,
  '/rinnozuki/opt/x-2024098733991039299-1-lg.webp': 1.777,
  '/rinnozuki/opt/x-2064794850671968291-1-lg.webp': 1.0,
};
