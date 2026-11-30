/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0d0f18', // Deep dark charcoal
        card: {
          DEFAULT: '#141824',
          foreground: '#f1f5f9',
          border: '#23293d',
        },
        primary: {
          DEFAULT: 'var(--color-primary, #f59e0b)',
          hover: 'var(--color-primary-hover, #d97706)',
          light: 'var(--color-primary-light, #fbbf24)',
          foreground: 'var(--color-primary-foreground, #0d0f18)',
        },
        surface: {
          50: '#f8fafc',
          100: '#1e2438',
          200: '#161a29',
          300: '#10131e',
          400: '#0b0d14',
        },
        status: {
          approved: '#10b981',
          pending: '#f59e0b',
          rejected: '#ef4444',
        }
      },
      boxShadow: {
        'bold': '0 8px 30px var(--theme-glow, rgba(245, 158, 11, 0.25))',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
