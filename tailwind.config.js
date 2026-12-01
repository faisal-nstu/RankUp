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
        // Dynamic Theme Palette (driven by CSS vars)
        primary: 'var(--theme-bg, #F7B52B)',
        'deep-black': 'var(--theme-ink, #080808)',
        'ink-text': 'var(--theme-ink-text, #FFFFFF)',
        'warm-cream': 'var(--theme-surface, #F4E9D0)',
        'muted-gold': 'var(--theme-muted, #D99B1D)',
        surface: {
          dark: '#111111',
          black: 'var(--theme-ink, #080808)',
          yellow: 'var(--theme-bg, #F7B52B)',
          cream: 'var(--theme-surface, #F4E9D0)',
        },
        status: {
          approved: '#10b981',
          pending: 'var(--theme-muted, #D99B1D)',
          rejected: '#ef4444',
        }
      },
      fontFamily: {
        sans: ['"Space Grotesk"', 'Archivo', 'system-ui', 'sans-serif'],
        display: ['Archivo', '"Space Grotesk"', 'sans-serif'],
        mono: ['"Space Grotesk"', 'monospace'],
      },
      letterSpacing: {
        tighter: '-0.05em',
        tight: '-0.025em',
        normal: '0',
        wide: '0.05em',
        wider: '0.1em',
        widest: '0.2em',
        mega: '0.3em',
      },
      backgroundImage: {
        'halftone': 'radial-gradient(circle, rgba(0, 0, 0, 0.12) 1.2px, transparent 1.2px)',
        'halftone-dark': 'radial-gradient(circle, rgba(247, 181, 43, 0.12) 1.2px, transparent 1.2px)',
      },
      backgroundSize: {
        'halftone': '12px 12px',
        'halftone-sm': '8px 8px',
      },
      boxShadow: {
        'brutal': '4px 4px 0px 0px var(--theme-ink, #080808)',
        'brutal-sm': '2px 2px 0px 0px var(--theme-ink, #080808)',
        'brutal-lg': '6px 6px 0px 0px var(--theme-ink, #080808)',
        'brutal-yellow': '4px 4px 0px 0px var(--theme-bg, #F7B52B)',
      }
    },
  },
  plugins: [],
}
