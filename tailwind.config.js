/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Onest', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'Noto Sans', 'sans-serif'],
      },
      colors: {
        gold: {
          DEFAULT: '#FFD700',
          light: '#FFED4E',
          dark: '#B8860B',
          sparkle: '#FFF8DC',
        },
      },
      animation: {
        'shimmer': 'shimmer 3s linear infinite',
        'eye-blink': 'blink 6s infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        blink: {
          '0%, 90%, 100%': { transform: 'scaleY(0)' },
          '95%': { transform: 'scaleY(1)' },
        },
      },
    },
  },
  plugins: [],
};