/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        v3: {
          black: '#111111',
          gold: '#C8A96A',
          'gold-dark': '#A68646',
          'gold-light': '#DFC896',
          bg: '#FAF9F6',
          cream: '#F2EFE9',
          border: '#E5E0D6',
          text: '#333333',
          muted: '#6E6A63',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
