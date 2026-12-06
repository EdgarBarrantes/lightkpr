/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: v('paper'),
        card: v('card'),
        ink: v('ink'),
        slate: v('slate'),
        sea: v('sea'),
        lamp: v('lamp'),
        fog: v('fog'),
        alert: v('alert'),
      },
      fontFamily: {
        display: ['"Source Serif 4 Variable"', 'Georgia', 'serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      maxWidth: { prose: '66ch' },
    },
  },
  plugins: [],
};
