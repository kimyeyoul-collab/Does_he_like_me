import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        blush: {
          50: '#FFF7F8',
          100: '#FDEBEE',
          200: '#FADADD',
          300: '#F4B8C4',
          400: '#EFA0B0',
          500: '#E27D92',
        },
        cream: {
          50: '#FFFDF9',
          100: '#FAF4EE',
          200: '#F3E9DE',
        },
        wine: {
          500: '#8E243D',
          600: '#7D2038',
          700: '#6A1A2F',
        },
        charcoal: {
          900: '#1E1E24',
          700: '#3B3B45',
          500: '#6B6B76',
          400: '#8A8A94',
        },
      },
      fontFamily: {
        sans: [
          'Pretendard Variable',
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'system-ui',
          'Noto Sans KR',
          'sans-serif',
        ],
        serif: ['"Noto Serif KR"', 'Apple SD Gothic Neo', 'serif'],
      },
      boxShadow: {
        card: '0 18px 40px -24px rgba(125, 32, 56, 0.35)',
        soft: '0 10px 30px -20px rgba(30, 30, 36, 0.35)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
