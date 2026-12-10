/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { snap: '#FFFC00', accent: { blue: '#0EADFF', red: '#F23C57', purple: '#A239CA' } },
      keyframes: {
        slideUp: { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
        slideIn: { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        pop: { from: { transform: 'scale(.92)', opacity: '0' }, to: { transform: 'none', opacity: '1' } },
      },
      animation: { 'slide-up': 'slideUp .28s ease-out', 'slide-in': 'slideIn .28s ease-out', fade: 'fade .2s ease-out', pop: 'pop .2s ease-out' },
    },
  },
  plugins: [],
};
