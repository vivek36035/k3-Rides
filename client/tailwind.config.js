/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        k3: {
          blue: '#1d55d6',
          navy: '#1e3a6e',
          slate: '#2c4b75',
          purple: '#4e3c6b',
          teal: '#2a5d58',
          maroon: '#634241',
          green: '#0f764a',
          red: '#dc2626',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02)',
        elevated: '0 10px 30px -10px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};
