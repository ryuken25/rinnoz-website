/**
 * Commission rates. These are commitments shown to clients and re-derived
 * server-side when quoting an order — never let the client submit its own
 * total. Tier names and blurbs are translated in the i18n dictionary under
 * `pricing.tiers.*`, paired to these arrays **by index**.
 */
export type StyleKey = 'Chibi' | 'Anime';
export type CropKey = 'Headshot' | 'Half Body' | 'Full Body' | 'Bust Up';
export type BackgroundKey = 'Simple' | 'Complex';

export type Tier = {
  /** Crop identifier — also the value submitted with an order. */
  type: CropKey;
  usd: number;
  /** Rupiah in thousands, matching how the site displays it (`IDR 25k`). */
  idrK: number;
  usdLabel: string;
  idrLabel: string;
  /**
   * Example artwork, cover first. Each one must show exactly this style and
   * crop, because clients pick a tier by it. Shown in a square frame.
   */
  images: readonly string[];
};

const opt = (name: string) => `/rinnozuki/opt/${name}.webp`;

export const pricing: Record<StyleKey, readonly Tier[]> = {
  Chibi: [
    { type: 'Headshot', usd: 5, idrK: 25, usdLabel: '$5', idrLabel: 'IDR 25k', images: [opt('tier-chibi-headshot')] },
    { type: 'Half Body', usd: 8, idrK: 45, usdLabel: '$8', idrLabel: 'IDR 45k', images: [opt('tier-chibi-half-1'), opt('tier-chibi-half-2')] },
    { type: 'Full Body', usd: 12, idrK: 60, usdLabel: '$12', idrLabel: 'IDR 60k', images: [opt('tier-chibi-full-1'), opt('tier-chibi-full-2')] },
  ],
  Anime: [
    { type: 'Bust Up', usd: 15, idrK: 75, usdLabel: '$15', idrLabel: 'IDR 75k', images: [opt('x-1949451538193416264-1-sm'), opt('tier-anime-bust')] },
    { type: 'Half Body', usd: 25, idrK: 110, usdLabel: '$25', idrLabel: 'IDR 110k', images: [opt('tier-anime-half'), opt('x-2024098733991039299-1-sm')] },
    { type: 'Full Body', usd: 40, idrK: 160, usdLabel: '$40', idrLabel: 'IDR 160k', images: [opt('tier-anime-full'), opt('x-2017652733084635532-1-sm')] },
  ],
} as const;

export const STYLE_KEYS: readonly StyleKey[] = ['Chibi', 'Anime'] as const;

/** Surcharge for a detailed background, added once regardless of character count. */
export const COMPLEX_BACKGROUND = { usd: 10, idrK: 50 } as const;

export const MIN_CHARACTERS = 1;
export const MAX_CHARACTERS = 4;

export type Estimate = { usd: number; idrK: number; label: string };

/**
 * The rate table `estimate()` reads. The admin CMS stores its own copy (see
 * `src/lib/cms/types.ts`); these constants are the defaults it starts from and
 * what the site falls back to when the CMS is unreachable.
 */
export type RateTable = {
  tiers: Record<StyleKey, readonly { type: CropKey; usd: number; idrK: number }[]>;
  complexBackground: { usd: number; idrK: number };
};

export const DEFAULT_RATES: RateTable = { tiers: pricing, complexBackground: COMPLEX_BACKGROUND };

/**
 * Base estimate for a commission. Deliberately pure and dependency-free so the
 * order API can call it to re-derive the quote from a submitted payload rather
 * than trusting a number the browser sent.
 *
 * Character count is clamped rather than rejected — this feeds a display label,
 * and validation of the raw input happens at the schema boundary.
 */
export function estimate(
  style: StyleKey,
  crop: CropKey,
  characters: number,
  background: BackgroundKey,
  rates: RateTable = DEFAULT_RATES,
): Estimate {
  const tiers = rates.tiers[style];
  const tier = tiers.find((t) => t.type === crop) ?? tiers[0];
  const n = Math.min(MAX_CHARACTERS, Math.max(MIN_CHARACTERS, Math.floor(characters) || MIN_CHARACTERS));
  const complex = background === 'Complex';

  const usd = tier.usd * n + (complex ? rates.complexBackground.usd : 0);
  const idrK = tier.idrK * n + (complex ? rates.complexBackground.idrK : 0);

  return { usd, idrK, label: `$${usd} / IDR ${idrK}k+` };
}
