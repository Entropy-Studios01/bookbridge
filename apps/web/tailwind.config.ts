import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          50: '#FAF7F2',
          100: '#F4EFE6',
          200: '#E7DFD2',
          300: '#D6CBB8',
        },
        ink: {
          900: '#1C1917',
          700: '#44403C',
          500: '#78716C',
          300: '#A8A29E',
        },
        brand: {
          700: '#11423F',
          600: '#134E4A',
          500: '#0F766E',
          100: '#E6F2F0',
          50: '#F2F9F8',
        },
        amberwarm: {
          600: '#B45309',
          500: '#C26D2D',
          100: '#FDF3E7',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
