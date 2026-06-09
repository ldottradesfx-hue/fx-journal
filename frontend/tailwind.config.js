/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          0: '#0a0b0e',
          1: '#0f1117',
          2: '#161b24',
          3: '#1d2333',
          4: '#252d3d',
        },
        accent: {
          green: '#00d4aa',
          red: '#ff4d6a',
          blue: '#3b82f6',
          yellow: '#f59e0b',
          purple: '#a855f7',
        },
        border: '#2a3347',
        muted: '#6b7a99',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
