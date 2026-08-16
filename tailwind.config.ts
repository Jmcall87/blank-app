import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        dusk: '#0E1123',
        veil: '#1B2044',
        amber: '#F2A65A',
        coral: '#E8785A',
        seaglass: '#6FD8C7',
        mist: '#E7E9F5',
      },
      fontFamily: {
        display: ['Newsreader', 'Georgia', 'serif'],
        body: ['Public Sans', 'system-ui', 'sans-serif'],
        mono: ['Spline Sans Mono', 'monospace'],
      },
      spacing: {
        '18': '4.5rem',
        '30': '7.5rem',
        '50': '12.5rem',
        '70': '17.5rem',
        '90': '22.5rem',
      },
      borderRadius: {
        '2px': '2px',
        'card': '24px',
      },
      boxShadow: {
        'glow-amber': '0 0 40px -8px #F2A65A',
        'glow-coral': '0 0 40px -8px #E8785A',
        'glow-seaglass': '0 0 40px -8px #6FD8C7',
      },
      backgroundImage: {
        'breath-gradient': 'linear-gradient(to bottom, #0E1123, #1B2044, #F2A65A, #E8785A, #0E1123)',
      },
      animation: {
        'breathe': 'breathe 10s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.8' },
          '50%': { transform: 'scale(1.05)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      screens: {
        'xs': '320px',
        '4k': '2560px',
      },
    },
  },
  plugins: [],
}

export default config
