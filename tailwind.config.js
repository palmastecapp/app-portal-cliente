/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './app/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontFamily: {
        sans: ['PlusJakartaSans_400Regular', 'Inter_400Regular', 'System'],
        'sans-medium': ['PlusJakartaSans_500Medium', 'Inter_500Medium', 'System'],
        'sans-semibold': ['PlusJakartaSans_600SemiBold', 'Inter_600SemiBold', 'System'],
        'sans-bold': ['PlusJakartaSans_700Bold', 'Inter_700Bold', 'System'],
        numeric: ['Inter_500Medium', 'System'],
        'numeric-bold': ['Inter_700Bold', 'System'],
        mono: ['JetBrainsMono_400Regular', 'Courier'],
        'mono-medium': ['JetBrainsMono_500Medium', 'Courier'],
      },
      colors: {
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
      },
    },
  },
  plugins: [],
};
