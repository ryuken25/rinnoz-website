/**
 * Gallery artwork, in display order. Prose (title / meta) lives in the i18n
 * dictionary under `gallery.items` and is paired to this list **by index** —
 * reorder one and you must reorder the other.
 *
 * Paths are local to `public/`. Never point these at the deployed origin: the
 * site must render correctly from any host, including local dev.
 */
export type GalleryItem = {
  /** Path under `public/`, served as-is (`images.unoptimized` is on). */
  src: string;
  /** Stable key for React lists and lightbox deep links. */
  id: string;
};

export const gallery: readonly GalleryItem[] = [
  { id: 'dry-flower', src: '/rinnozuki/social/x/x-2064794850671968291-1.jpg' },
  { id: 'night-song', src: '/rinnozuki/social/x/x-2024098733991039299-1.jpg' },
  { id: 'iris-out', src: '/rinnozuki/social/x/x-2017652733084635532-1.jpg' },
  { id: 'winter-present', src: '/rinnozuki/social/x/x-2003998581175603589-1.jpg' },
  { id: 'halloween-shadow', src: '/rinnozuki/social/x/x-1984891587219112059-1.jpg' },
  { id: 'soft-catgirl', src: '/rinnozuki/social/x/x-1949451538193416264-1.jpg' },
  { id: 'commission-sheet', src: '/rinnozuki/portfolio/artwork-01.jpg' },
  { id: 'chibi-anime-sheet', src: '/rinnozuki/portfolio/artwork-02.jpg' },
  { id: 'sticker-emote', src: '/rinnozuki/portfolio/artwork-05.jpg' },
] as const;

export const heroImage = '/rinnozuki/social/x/x-1962047085425139989-1.jpg';
export const avatarImage = '/rinnozuki/avatar/rinnozuki-avatar.jpg';
export const priceSheetImage = '/rinnozuki/pricing/rinnozuki-price-list.jpg';
