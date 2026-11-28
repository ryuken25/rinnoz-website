import type { BrandIconName } from '@/components/BrandIcon';

/**
 * Official accounts only, as listed on https://rinnozuki.carrd.co/ (YouTube,
 * TikTok, Twitch and SociaBuzz profile URLs come from there).
 *
 * `icon` is omitted for brands with no simple-icons entry (VGen, Carrd,
 * SociaBuzz); those render as a text monogram instead. Do not substitute a
 * hand-drawn glyph. `handle` is shown under the platform name.
 */
export type Social = {
  label: string;
  handle: string;
  href: string;
  icon?: BrandIconName;
};

export const socials: readonly Social[] = [
  { label: 'Instagram', handle: '@rinnozuki24', href: 'https://www.instagram.com/rinnozuki24/', icon: 'instagram' },
  { label: 'X / Twitter', handle: '@Rinnozuki24', href: 'https://x.com/Rinnozuki24', icon: 'x' },
  { label: 'Discord', handle: 'Witch Confluence', href: 'https://discord.gg/mGCwPuf66', icon: 'discord' },
  { label: 'VGen', handle: 'Rinnozuki24', href: 'https://vgen.co/Rinnozuki24' },
  { label: 'Fiverr', handle: 'rinnoz', href: 'https://www.fiverr.com/rinnoz', icon: 'fiverr' },
  { label: 'SociaBuzz', handle: 'rinnoz', href: 'https://sociabuzz.com/rinnoz' },
  { label: 'YouTube', handle: '@rinnozuki24', href: 'https://www.youtube.com/@rinnozuki24', icon: 'youtube' },
  { label: 'TikTok', handle: '@rinnozuki24', href: 'https://www.tiktok.com/@rinnozuki24', icon: 'tiktok' },
  { label: 'Twitch', handle: 'rinnozuki24', href: 'https://www.twitch.tv/rinnozuki24', icon: 'twitch' },
  { label: 'Carrd', handle: 'rinnoz.carrd.co', href: 'https://rinnoz.carrd.co/' },
] as const;

export const instagramUrl = 'https://www.instagram.com/rinnozuki24/';
export const discordUrl = 'https://discord.gg/mGCwPuf66';
export const xUrl = 'https://x.com/Rinnozuki24';

/** Where order notifications land. Mirrored by `ORDER_EMAIL_TO` on the server. */
export const orderEmail = 'takayuki.rinnozuki@gmail.com';
