/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#EEF2F7',
          100: '#D4DFEC',
          200: '#A9BFD9',
          300: '#7E9FC6',
          400: '#4E78AB',
          500: '#2B5180',
          600: '#1D3D66',
          700: '#142B4A',
          800: '#0F2138',
          900: '#0A1626',
        },
        royal: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
        },
        teal: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 33, 56, 0.06), 0 1px 2px -1px rgba(15, 33, 56, 0.04)',
        'card-hover': '0 10px 25px -5px rgba(15, 33, 56, 0.08), 0 4px 10px -4px rgba(15, 33, 56, 0.04)',
      },
    },
  },
  plugins: [],
};
