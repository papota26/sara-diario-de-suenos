/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: v('cream'),
        on: v('on'),
        paper: v('paper'),
        ink: v('ink'),
        muted: v('muted'),
        line: v('line'),
        sage: { DEFAULT: v('sage'), deep: v('sage-deep'), soft: v('sage-soft') },
        rose: { DEFAULT: v('rose'), deep: v('rose-deep'), soft: v('rose-soft') },
        gold: { DEFAULT: v('gold'), deep: v('gold-deep'), soft: v('gold-soft') },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        serif: ['Lora', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(60 50 40 / .04), 0 8px 24px -12px rgb(60 50 40 / .12)',
        lift: '0 2px 4px rgb(60 50 40 / .05), 0 18px 40px -16px rgb(60 50 40 / .22)',
      },
    },
  },
  plugins: [],
};
