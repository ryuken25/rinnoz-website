"use client";
import { useTheme } from '@/theme/useTheme';

/**
 * Icon + label describe the theme you switch TO, matching the design canvas
 * (night → "☀ Light", light → "☾ Night").
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';
  const icon = isLight ? '☾' : '☀';
  const label = isLight ? 'Night' : 'Light';

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        title="Ganti tema"
        aria-label={`Ganti ke tema ${label}`}
        className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-chipbg text-[13px] text-accent transition-colors hover:bg-soft"
      >
        <span aria-hidden="true">{icon}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title="Ganti tema"
      aria-label={`Ganti ke tema ${label}`}
      className="inline-flex items-center gap-[7px] rounded-full bg-chipbg py-1.5 pl-2.5 pr-3.5 text-[12.5px] font-semibold text-accent2 transition-colors hover:bg-soft"
    >
      <span aria-hidden="true" className="text-sm text-accent">
        {icon}
      </span>
      {label}
    </button>
  );
}
