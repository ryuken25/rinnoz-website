import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Redesign tokens — the values live in globals.css (:root / [data-theme="light"]).
        card: 'var(--card)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        faint: 'var(--faint)',
        faint2: 'var(--faint2)',
        border: 'var(--border)',
        divider: 'var(--divider)',
        accent: 'var(--accent)',
        accent2: 'var(--accent2)',
        btn: 'var(--btn)',
        soft: 'var(--soft)',
        chipbg: 'var(--chipbg)',
        notebg: 'var(--notebg)',
        footbg: 'var(--footbg)',
        navbg: 'var(--navbg)',
        inputbg: 'var(--inputbg)',
        onbtn: 'var(--on-btn)',
        moon: 'var(--moon)',
        line: 'var(--line)',
        canvas: 'var(--bg-solid)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        error: 'var(--error)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'sans-serif'],
      },
      borderRadius: { card: 'var(--r-card)', input: 'var(--r-input)', pill: 'var(--r-pill)' },
      boxShadow: { shad: 'var(--shad)', 'shad-sm': 'var(--shad-sm)' },
    },
  },
  plugins: [],
} satisfies Config;
