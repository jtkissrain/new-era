/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#090b10',
          900: '#0f1219',
          850: '#141923',
          800: '#1a212e',
          700: '#252e3f',
          600: '#344056',
        },
        gold: {
          100: '#f7efd8',
          200: '#edd9a3',
          300: '#dfc072',
          400: '#cfa44c',
          500: '#b88933',
          600: '#8f6823',
          700: '#694a17',
          800: '#47310f',
        },
        parchment: {
          100: '#f5efe2',
          200: '#e3d9c5',
          300: '#bfb39c',
          400: '#8f8470',
        },
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', '"Songti SC"', '"STSong"', 'Georgia', 'serif'],
        sans: ['"Inter"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Cascadia Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'gold-glow': '0 0 18px rgba(207, 164, 76, 0.18)',
        'gold-sm': '0 0 10px rgba(207, 164, 76, 0.12)',
        'panel': '0 8px 30px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
}
