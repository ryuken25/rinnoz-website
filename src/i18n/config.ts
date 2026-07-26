export type Locale = 'id' | 'en' | 'jp';
export const LOCALES: readonly Locale[] = ['id', 'en', 'jp'] as const;
export const DEFAULT_LOCALE: Locale = 'id';
export const FALLBACK_LOCALE: Locale = 'en';
export const LOCALE_STORAGE_KEY = 'rinnoz-lang';

/** Short pill labels for the ID / EN / JP switcher. Not translated — they label the language itself. */
export const LOCALE_LABELS: Record<Locale, string> = { id: 'ID', en: 'EN', jp: 'JP' };

/** BCP-47 code for <html lang>. Note `jp` is the storage key; `ja` is the correct language tag. */
export const HTML_LANG: Record<Locale, string> = { id: 'id', en: 'en', jp: 'ja' };

export function isLocale(value: unknown): value is Locale {
  return value === 'id' || value === 'en' || value === 'jp';
}
