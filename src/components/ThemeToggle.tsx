"use client";
import { useTheme } from '@/theme/useTheme';
import { useI18n } from '@/i18n/useI18n';
import { Crescent } from './Crescent';

/** The icon shows the theme you switch TO: the sun for day, the crescent for night. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const isLight = theme === 'light';
  const label = t(isLight ? 'nav.themeToNight' : 'nav.themeToLight');

  return (
    <button
      type="button"
      onClick={toggleTheme}
      data-theme-toggle
      title={label}
      aria-label={label}
      className="grid h-11 w-11 flex-none place-items-center text-ink transition-colors duration-150 hover:text-accent"
    >
      {isLight ? (
        <Crescent className="h-[18px] w-[18px]" />
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4.6" fill="currentColor" stroke="none" />
          <path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M19.2 4.8l-1.7 1.7M6.5 17.5l-1.7 1.7" />
        </svg>
      )}
    </button>
  );
}
