/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
    '../../packages/shared-ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ivory: '#F7F1E8',
        cream: '#F3EBDD',
        'dusty-rose': '#D8B6A5',
        terracotta: '#A85F48',
        'burnt-brown': '#704638',
        espresso: '#3A281F',
        sage: '#89917A',
        forest: '#28382D',
        blush: '#E9DCCE',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        script: ['"Alex Brush"', 'cursive'],
      },
      maxWidth: {
        gallery: '1440px',
      },
    },
  },
  plugins: [],
};
