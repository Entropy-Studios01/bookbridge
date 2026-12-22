import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          50: '#FAF9F6',
          100: '#F3F1EC',
          200: '#E5E0D8',
          300: '#D1C9BC',
        },
        ink: {
          900: '#0F172A',
          700: '#334155',
          500: '#64748B',
          300: '#94A3B8',
        },
        bridge: {
          900: '#0A2E5C',
          800: '#0E3F7D',
          700: '#0B4F9C',
          600: '#1D4ED8',
          500: '#2563EB',
          100: '#DBEAFE',
          50: '#EFF6FF',
        },
        amberwarm: {
          600: '#B45309',
          500: '#D97706',
          100: '#FEF3C7',
          50: '#FFFBEB',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -8px rgba(15, 23, 42, 0.07)',
        elevated: '0 2px 6px rgba(15, 23, 42, 0.05), 0 20px 48px -16px rgba(11, 79, 156, 0.14)',
      },
    },
  },
  plugins: [],
};

export default config;
