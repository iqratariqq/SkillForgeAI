/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        // Dark background layers — GitHub-style depth
        surface: {
          DEFAULT: '#0d1117',  // page bg
          1: '#161b22',        // card bg
          2: '#21262d',        // elevated card / input bg
          3: '#30363d',        // borders / dividers
        },
        // Indigo/violet accent
        indigo: {
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
        },
        violet: {
          400: '#a78bfa',
          500: '#8b5cf6',
        },
        // Text hierarchy
        text: {
          primary: '#e6edf3',
          secondary: '#8b949e',
          muted: '#484f58',
        },
        // Status colors
        success: {
          DEFAULT: '#238636',
          bg: '#0f2a14',
          border: '#2ea043',
          text: '#3fb950',
        },
        warning: {
          DEFAULT: '#9e6a03',
          bg: '#271c00',
          border: '#9e6a03',
          text: '#d29922',
        },
        danger: {
          DEFAULT: '#da3633',
          bg: '#2d0f0e',
          border: '#da3633',
          text: '#f85149',
        },
        info: {
          bg: '#0d2136',
          border: '#1f6feb',
          text: '#58a6ff',
        },
      },
      borderColor: {
        DEFAULT: '#30363d',
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'pulse-slow': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.25s ease-out',
        'fade-in': 'fade-in 0.2s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
        'pulse-slow': 'pulse-slow 2s ease-in-out infinite',
        'shimmer': 'shimmer 1.8s linear infinite',
      },
    },
  },
  plugins: [],
};
