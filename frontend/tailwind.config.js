import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.resolve(__dirname, 'index.html').replace(/\\/g, '/'),
    path.resolve(__dirname, 'src/**/*.js').replace(/\\/g, '/'),
    './index.html',
    './src/**/*.js',
  ],
  theme: {
    extend: {
      colors: {
        skyla: {
          midnight: '#050505',
          deep: '#0A0A0A',
          surface: '#101010',
          card: '#121212',
          cardHover: '#181818',
          border: '#2A2315',
          borderGold: 'rgba(212, 166, 74, 0.22)',
          gold: '#D4A64A',
          goldLight: '#F5D58A',
          goldGlow: '#FFD98A',
          goldDark: '#9E7628',
          ivory: '#FDFBF7',
          ivoryMuted: '#E8D8B8',
          champagne: '#F5D58A',
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        }
      }
    },
  },
  plugins: [],
};
