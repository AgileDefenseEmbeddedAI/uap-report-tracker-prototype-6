/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'navy-deepest': '#061033',
        'navy-deep': '#0b2451',
        'navy-mid': '#1f3864',
        'red-primary': '#d23c3a',
        'red-dark': '#c24841',
        'red-bright': '#ff5a58',
        'blue-primary': '#4386c3',
        'blue-light': '#a9d8fb',
        'blue-vivid': '#0092ff',
        'orange-accent': '#efb16a',
      },
      fontFamily: {
        sans: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0px',
        none: '0px',
        sm: '0px',
        md: '0px',
        lg: '0px',
        xl: '0px',
        '2xl': '0px',
        full: '0px',
      },
    },
  },
  plugins: [],
};
