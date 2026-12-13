/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14213d',
        muted: '#64748b',
        brand: '#126b70',
        'brand-dark': '#0c4f54',
        canvas: '#f5f7fb',
      },
      boxShadow: {
        card: '0 12px 34px rgba(20, 33, 61, 0.07)',
      },
    },
  },
  plugins: [],
};
