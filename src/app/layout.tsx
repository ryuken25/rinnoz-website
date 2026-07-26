import type { Metadata } from 'next';
import { Schibsted_Grotesk } from 'next/font/google';
import { I18nProvider } from '@/i18n/I18nProvider';
import { ThemeProvider, THEME_STORAGE_KEY, DEFAULT_THEME } from '@/theme/ThemeProvider';
import './globals.css';

const sans = Schibsted_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://rinnoz.vercel.app';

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
  title: 'RinnOZ Art Commission | Anime & Chibi Illustration',
  description:
    'Commission website for RinnOZ / Rinnozuki, Indonesian digital illustrator for anime, chibi, emotes, character art, and soft moody illustrations.',
  keywords: ['RinnOZ', 'Rinnozuki', 'anime commission', 'chibi commission', 'digital illustration', 'Indonesia artist', 'character art'],
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    shortcut: ['/favicon.svg'],
  },
  openGraph: {
    title: 'RinnOZ Art Commission',
    description: 'Anime & chibi commissions by RinnOZ / Rinnozuki',
    url: '/',
    images: ['/rinnozuki/avatar/rinnozuki-avatar.jpg'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme={DEFAULT_THEME} className={sans.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: noFlashThemeScript }} />
        <ThemeProvider>
          <I18nProvider>{children}</I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
