import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          900: '#111214',
          800: '#1C1E21',
          700: '#2C2F31',
          600: '#3F433C',
          500: '#52564E',
          400: '#7B8074',
          300: '#A9AE9F',
          200: '#CFD3C6',
          100: '#E4E7DC',
        },
        olive: {
          50: '#F4F7EC',
          100: '#EEF2E6',
          200: '#DCE2D0',
          300: '#C6D0B2',
          400: '#93A271',
          500: '#6F8342',
          600: '#5D7034',
          700: '#556B2F',
          800: '#414F23',
        },
        mist: {
          50: '#F7F8F5',
          100: '#F1F3ED',
          200: '#E6E8E0',
          300: '#D9DCD2',
        },
        sand: {
          50: '#FAF8F3',
          100: '#F2EEE4',
          200: '#E4DECE',
        },
        clay: {
          100: '#F4EBE3',
          200: '#E7D6C7',
          700: '#7B5636',
        },
        khaki: {
          100: '#EFEBD8',
          200: '#E1DCC4',
          700: '#685E31',
        },
        sage: {
          100: '#E7EAE5',
          200: '#D6DBD5',
          700: '#4A554F',
        },
      },
      fontFamily: {
        sans: [
          'Pretendard Variable',
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'system-ui',
          'Apple SD Gothic Neo',
          'Malgun Gothic',
          'sans-serif',
        ],
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
      boxShadow: {
        card: '0 1px 2px rgba(17, 18, 20, 0.04), 0 18px 40px -30px rgba(17, 18, 20, 0.35)',
        soft: '0 1px 2px rgba(17, 18, 20, 0.05)',
        lift: '0 2px 6px rgba(17, 18, 20, 0.04), 0 24px 48px -32px rgba(17, 18, 20, 0.4)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};

export default config;
