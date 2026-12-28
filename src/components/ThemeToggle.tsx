"use client";
import { useTheme } from '@/theme/useTheme';
import { useI18n } from '@/i18n/useI18n';

/** The site's moon as a switch: a crescent at night, a full disc by day. */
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
      className="grid h-11 w-11 flex-none place-items-center"
    >
      <span aria-hidden="true" className="phase" style={{ '--phase': '24px', '--lit': isLight ? 1 : 0.34, '--i': 0 } as React.CSSProperties}>
        <i />
      </span>
    </button>
  );
}
