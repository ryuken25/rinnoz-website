import type { BrandIconName } from '@/components/BrandIcon';

/**
 * Official accounts only. Anything without a verified profile URL stays out —
 * the pre-redesign list carried YouTube, TikTok and Twitch entries pointing at
 * the platforms' own homepages, which is worse than not listing them at all.
 *
 * `icon` is omitted for brands with no simple-icons entry (VGen, Carrd); those
 * render as a text wordmark instead. Do not substitute a hand-drawn glyph.
 */
export type Social = {
  label: string;
  href: string;
  icon?: BrandIconName;
};

export const socials: readonly Social[] = [
  { label: 'Instagram', href: 'https://www.instagram.com/rinnozuki24/', icon: 'instagram' },
  { label: 'X / Twitter', href: 'https://x.com/Rinnozuki24', icon: 'x' },
  { label: 'Discord — Witch Confluence', href: 'https://discord.gg/mGCwPuf66', icon: 'discord' },
  { label: 'VGen', href: 'https://vgen.co/Rinnozuki24' },
  { label: 'Fiverr', href: 'https://www.fiverr.com/rinnoz', icon: 'fiverr' },
  { label: 'Commission Carrd', href: 'https://rinnoz.carrd.co/' },
] as const;

export const instagramUrl = 'https://www.instagram.com/rinnozuki24/';
export const discordUrl = 'https://discord.gg/mGCwPuf66';
export const xUrl = 'https://x.com/Rinnozuki24';

/** Where order notifications land. Mirrored by `ORDER_EMAIL_TO` on the server. */
export const orderEmail = 'takayuki.rinnozuki@gmail.com';
