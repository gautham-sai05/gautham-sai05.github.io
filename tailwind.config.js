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
      fontSize: {
        label: ['var(--text-label)', { lineHeight: '1.4' }],
        meta: ['var(--text-meta)', { lineHeight: '1.45' }],
        small: ['var(--text-small)', { lineHeight: '1.5' }],
        body: ['var(--text-body)', { lineHeight: '1.6' }],
        lede: ['var(--text-lede)', { lineHeight: '1.4' }],
        h3: ['var(--text-h3)', { lineHeight: '1.15' }],
        h2: ['var(--text-h2)', { lineHeight: '1.02' }],
        h1: ['var(--text-h1)', { lineHeight: '0.95' }],
      },
      maxWidth: {
        page: '1360px',
        measure: 'var(--measure)',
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
