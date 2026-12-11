/** @type {import('tailwindcss').Config} */
// All colours resolve to CSS variables defined in app/globals.css, so both
// themes (html[data-theme="light" | "dark"]) apply to everything automatically.
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './content/**/*.ts'],
  theme: {
    screens: {
      sm: '600px',
      md: '820px',
      lg: '1080px',
      xl: '1360px',
    },
    extend: {
      colors: {
        bg: 'var(--bg)',
        'bg-2': 'var(--bg-2)',
        'bg-3': 'var(--bg-3)',
        ink: 'var(--ink)',
        'ink-2': 'var(--ink-2)',
        'ink-3': 'var(--ink-3)',
        rule: 'var(--rule)',
        'rule-strong': 'var(--rule-strong)',
        signal: 'var(--signal)',
        'signal-ink': 'var(--signal-ink)',
        link: 'var(--link)',
        copper: 'var(--copper)',
        scope: 'var(--scope-bg)',
        'scope-grid': 'var(--scope-grid)',
        'scope-ink': 'var(--scope-ink)',
        'ch-uart': 'var(--ch-uart)',
        'ch-can': 'var(--ch-can)',
        'ch-pwr': 'var(--ch-pwr)',
        'ch-clk': 'var(--ch-clk)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      maxWidth: {
        page: '1360px',
        measure: '64ch',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
  plugins: [
    function ({ addVariant }) {
      addVariant('pointer-fine', '@media (pointer: fine)');
      addVariant('pointer-coarse', '@media (pointer: coarse)');
    },
  ],
};
