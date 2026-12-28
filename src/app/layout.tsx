import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Grenze_Gotisch, Schibsted_Grotesk } from 'next/font/google';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ThemeProvider, THEME_STORAGE_KEY, DEFAULT_THEME } from '@/theme/ThemeProvider';
import './globals.css';
import './witch.css';

const sans = Schibsted_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

/** Display face: half blackletter, half roman. The witchy, storybook half of the pairing. */
const gotisch = Grenze_Gotisch({
  subsets: ['latin'],
  weight: '600',
  variable: '--font-gotisch',
  display: 'swap',
});

/**
 * Only for text layers on admin canvas sections (`font: 'serif'` in CanvasView),
 * whose layouts were drawn with this face. Not preloaded: pages without such a
 * section never download it.
 */
const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
  preload: false,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#260F41',
};

const FALLBACK_SITE_URL = 'https://rinnoz.vercel.app';

/**
 * `metadataBase` needs a parseable absolute URL, and a bad value here fails the
 * whole build during page-data collection with an opaque `Invalid URL`.
 *
 * That is not hypothetical: `NEXT_PUBLIC_SITE_URL` is flagged Sensitive in the
 * Vercel project, so `vercel pull` writes the literal string `[SENSITIVE]` into
 * the local env and a prebuilt `vercel build` then dies on it. Fall back rather
 * than take the site down over a malformed origin.
 */
function resolveSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return FALLBACK_SITE_URL;
  try {
    return new URL(raw).toString();
  } catch {
    return FALLBACK_SITE_URL;
  }
}

const siteUrl = resolveSiteUrl();

/**
 * Runs before first paint so a stored `light` preference never flashes night
 * first. Mirrors resolveInitialTheme() in ThemeProvider — keep the two in sync.
 */
const noFlashThemeScript = `(function(){try{var s=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var t=(s==='light'||s==='night')?s:${JSON.stringify(
  DEFAULT_THEME,
)};document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "RinnOZ's Art Commission ☾ Anime & Chibi",
  description:
    'Commission page of RinnOZ (Rinn), an Indonesian illustrator drawing anime and chibi characters. Commission status: OPEN.',
  keywords: ['RinnOZ', 'Rinnozuki', 'anime commission', 'chibi commission', 'digital illustration', 'Indonesia artist', 'character art'],
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    shortcut: ['/favicon.svg'],
  },
  openGraph: {
    title: "RinnOZ's Art Commission",
    description: 'Anime & chibi commissions by RinnOZ. Commission status: OPEN.',
    url: '/',
    type: 'website',
    siteName: "RinnOZ's Art Commission",
    images: [{ url: '/rinnozuki/og.jpg', width: 1200, height: 630, alt: 'Illustration by RinnOZ: a blue-haired girl walking through a night forest lit by fireflies' }],
  },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme={DEFAULT_THEME} className={`${sans.variable} ${gotisch.variable} ${serif.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: noFlashThemeScript }} />
        <ThemeProvider>
          <I18nProvider>{children}</I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
