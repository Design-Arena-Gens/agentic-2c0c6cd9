import type { Config } from 'tailwindcss';

export default {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        hud: {
          bg: '#06080F',
          ring: '#11F3FF',
          accent: '#9B5CFF'
        }
      },
      boxShadow: {
        glow: '0 0 30px rgba(17, 243, 255, 0.45)'
      },
      animation: {
        pulseSoft: 'pulseSoft 2.5s ease-in-out infinite'
      },
      keyframes: {
        pulseSoft: {
          '0%, 100%': { opacity: 0.75 },
          '50%': { opacity: 1 }
        }
      }
    }
  },
  plugins: []
} satisfies Config;
