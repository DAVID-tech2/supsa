/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          cyan: '#00AEEF',
          'cyan-hover': '#0284C7',
          'soft-ice': '#E0F2FE',
          'light-cyan': '#F0F9FF',
          crimson: '#C81E2B',
          navy: '#0B2241',
          midnight: '#081933',
          'navy-elevated': '#132F57',
          'navy-surface': '#0E2547',
          bg: '#F8FAFC',
          surface: '#FFFFFF',
          muted: '#F1F5F9',
          border: '#E2E8F0',
          emerald: '#16A34A',
          orange: '#F97316',
          gold: '#D99B26',
        },
      },
      fontFamily: {
        display: ['"Outfit"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};

