/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#F4F7FD',
        card: '#FFFFFF',
        'card-hover': '#EEF3FC',
        border: '#DFE7F5',
        primary: {
          DEFAULT: '#2452E8',
          hover: '#1B3FC4',
          light: '#A9C1F5',
        },
        secondary: '#5B7FE0',
        success: '#15A45C',
        warning: '#D97706',
        danger: '#E13B3B',
        muted: '#66719A',
        foreground: '#121A33',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
