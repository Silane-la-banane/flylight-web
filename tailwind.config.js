/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'rgb(var(--color-text) / <alpha-value>)',
        muted: 'rgb(var(--color-text-muted) / <alpha-value>)',
        brand: 'rgb(var(--color-brand) / <alpha-value>)',
        'brand-dark': 'rgb(var(--color-brand-hover) / <alpha-value>)',
        'brand-soft': 'rgb(var(--color-brand-soft) / <alpha-value>)',
        canvas: 'rgb(var(--color-bg) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        'surface-raised': 'rgb(var(--color-surface-raised) / <alpha-value>)',
        line: 'rgb(var(--color-line) / <alpha-value>)',
        success: 'rgb(var(--color-success) / <alpha-value>)',
        info: 'rgb(var(--color-info) / <alpha-value>)',
        warning: 'rgb(var(--color-warning) / <alpha-value>)',
        danger: 'rgb(var(--color-danger) / <alpha-value>)',
        slate: {
          50: 'rgb(var(--color-surface-raised) / <alpha-value>)',
          100: 'rgb(var(--color-surface-raised) / <alpha-value>)',
          200: 'rgb(var(--color-line) / <alpha-value>)',
          300: 'rgb(var(--color-line) / <alpha-value>)',
          400: 'rgb(var(--color-text-muted) / <alpha-value>)',
          600: 'rgb(var(--color-text-muted) / <alpha-value>)',
        },
        emerald: {
          50: 'rgb(var(--color-success) / 0.12)',
          200: 'rgb(var(--color-success) / 0.45)',
          600: 'rgb(var(--color-success) / <alpha-value>)',
          800: 'rgb(var(--color-success) / <alpha-value>)',
          900: 'rgb(var(--color-success) / <alpha-value>)',
        },
        sky: {
          50: 'rgb(var(--color-info) / 0.12)',
          200: 'rgb(var(--color-info) / 0.45)',
          900: 'rgb(var(--color-info) / <alpha-value>)',
        },
        rose: {
          50: 'rgb(var(--color-danger) / 0.12)',
          200: 'rgb(var(--color-danger) / 0.45)',
          600: 'rgb(var(--color-danger) / <alpha-value>)',
          700: 'rgb(var(--color-danger) / <alpha-value>)',
          800: 'rgb(var(--color-danger) / <alpha-value>)',
          900: 'rgb(var(--color-danger) / <alpha-value>)',
        },
        amber: {
          50: 'rgb(var(--color-warning) / 0.12)',
          900: 'rgb(var(--color-warning) / <alpha-value>)',
        },
      },
      fontSize: {
        xs: ['0.875rem', { lineHeight: '1.25rem' }],
        sm: ['1rem', { lineHeight: '1.5rem' }],
      },
      boxShadow: {
        card: '0 8px 24px rgba(0, 0, 0, 0.18)',
      },
    },
  },
  plugins: [],
};
