/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#0A0A0A',
        surface: '#141414',
        border: '#2A2A2A',
        primary: '#FFFFFF',
        secondary: '#888888',
        gold: '#D4AF37',
        'gold-hover': '#F0C940',
        error: '#E53935',
        success: '#43A047',
      },
      fontFamily: {
        'display': ['BarlowCondensed_700Bold'],
        'body': ['DMSans_400Regular'],
        'body-medium': ['DMSans_500Medium'],
        'body-bold': ['DMSans_700Bold'],
      },
    },
  },
  plugins: [],
};
