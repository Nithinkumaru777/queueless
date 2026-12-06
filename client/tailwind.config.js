/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      paper: {
        DEFAULT: 'rgb(var(--color-paper) / <alpha-value>)',
        light: 'rgb(var(--color-paper-light) / <alpha-value>)',
        deep: 'rgb(var(--color-paper-deep) / <alpha-value>)',
      },
      ink: {
        DEFAULT: 'rgb(var(--color-ink) / <alpha-value>)',
        soft: 'rgb(var(--color-ink-soft) / <alpha-value>)',
        muted: 'rgb(var(--color-ink-muted) / <alpha-value>)',
        card: 'rgb(var(--color-ink-card) / <alpha-value>)',
      },
      signal: {
        DEFAULT: 'rgb(var(--color-signal) / <alpha-value>)',
        dark: 'rgb(var(--color-signal-dark) / <alpha-value>)',
      },
      teal: {
        DEFAULT: 'rgb(var(--color-teal) / <alpha-value>)',
        light: 'rgb(var(--color-teal-light) / <alpha-value>)',
      },
      marigold: {
        DEFAULT: 'rgb(var(--color-marigold) / <alpha-value>)',
        deep: 'rgb(var(--color-marigold-deep) / <alpha-value>)',
      },
      line: {
        DEFAULT: 'rgb(var(--color-line) / <alpha-value>)',
        dark: 'rgb(var(--color-line-dark) / <alpha-value>)',
      },
    },
    fontFamily: {
      display: ['"Fraunces"', 'Georgia', 'serif'],
      sans: ['"Satoshi"', '"Noto Sans Kannada"', 'sans-serif'],
      mono: ['"JetBrains Mono"', 'monospace'],
      kannada: ['"Noto Sans Kannada"', '"Satoshi"', 'sans-serif'],
    },
    extend: {
      boxShadow: {
        slip: '0 2px 0 0 rgb(var(--color-ink) / 0.12)',
        'slip-lift': '0 10px 24px -8px rgb(var(--color-ink) / 0.18), 0 2px 0 0 rgb(var(--color-ink) / 0.14)',
        press: '0 1px 0 0 rgb(var(--color-ink) / 0.9)',
        stamp: 'inset 0 0 0 2px currentColor',
      },
      borderRadius: {
        slip: '3px',
      },
      letterSpacing: {
        board: '0.14em',
        stamp: '0.18em',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translate3d(0%, 0, 0)' },
          '100%': { transform: 'translate3d(-50%, 0, 0)' },
        },
        pulseMarigold: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.72', transform: 'scale(1.03)' },
        },
        ticketFeed: {
          '0%': { transform: 'translateY(-14px)', opacity: '0.45' },
          '50%': { transform: 'translateY(0px)', opacity: '0.9' },
          '100%': { transform: 'translateY(-14px)', opacity: '0.45' },
        },
      },
      animation: {
        marquee: 'marquee 34s linear infinite',
        'pulse-marigold': 'pulseMarigold 2s ease-in-out infinite',
        'ticket-feed': 'ticketFeed 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
