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
          DEFAULT: '#8b5cf6', // Violet accent
          hover: '#7c3aed',
          light: '#a78bfa',
          dark: '#6d28d9',
        },
        surface: {
          50: '#f8fafc',
          100: '#1e2438',
          200: '#161a29',
          300: '#10131e',
          400: '#0b0d14',
        },
        uno: {
          red: '#ef4444',
          blue: '#3b82f6',
          green: '#22c55e',
          yellow: '#eab308',
        },
        status: {
          approved: '#10b981',
          pending: '#f59e0b',
          rejected: '#ef4444',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
