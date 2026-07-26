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
        arcane: 'var(--arcane)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'sans-serif'],
      },
      borderRadius: { card: 'var(--r-card)', input: 'var(--r-input)', pill: 'var(--r-pill)' },
      boxShadow: {
        shad: 'var(--shad)',
        'shad-sm': 'var(--shad-sm)',
        atelier: '0 24px 80px rgba(8,7,20,.42)',
        glow: '0 0 60px rgba(216,198,255,.24)',
        blush: '0 0 42px rgba(255,158,216,.2)',
      },
      backgroundImage: { glow: 'var(--glow)', page: 'var(--bg)' },
      keyframes: {
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-14px)' } },
        twinkle: { '0%,100%': { opacity: '.35' }, '50%': { opacity: '1' } },
      },
      animation: { floaty: 'floaty 7s ease-in-out infinite', twinkle: 'twinkle 3.8s ease-in-out infinite' },
    },
  },
  plugins: [],
} satisfies Config;
