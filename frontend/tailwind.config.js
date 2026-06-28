/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        space: {
          black: '#03000b',       // Deep space background
          dark: '#080a1a',        // Card backgrounds
          gray: '#12142e',        // Subtle borders
          card: 'rgba(8, 10, 26, 0.65)'
        },
        neon: {
          cyan: '#06b6d4',        // Operations / nominal
          purple: '#8b5cf6',      // Active feeds / AI
          pink: '#d946ef',        // High-energy / solar flare
          amber: '#f59e0b',       // Warning states
          red: '#ef4444'          // Critical danger
        }
      },
      fontFamily: {
        mono: ['Share Tech Mono', 'Courier New', 'Courier', 'monospace'],
        sans: ['Quicksand', 'Outfit', 'Inter', 'sans-serif']
      },
      boxShadow: {
        'glow-cyan': '0 0 15px rgba(6, 182, 212, 0.45)',
        'glow-purple': '0 0 15px rgba(139, 92, 246, 0.45)',
        'glow-pink': '0 0 15px rgba(217, 70, 239, 0.45)',
        'glow-red': '0 0 15px rgba(239, 68, 68, 0.45)',
        'glow-amber': '0 0 15px rgba(245, 158, 11, 0.45)'
      },
      animation: {
        'radar': 'radar-sweep 8s linear infinite',
        'scanline': 'scan 8s linear infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-cyan-pulse': 'cyan-pulse 2s ease-in-out infinite',
        'glow-red-pulse': 'red-pulse 1.5s ease-in-out infinite',
        'float': 'floating 6s ease-in-out infinite'
      },
      keyframes: {
        'radar-sweep': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' }
        },
        'scan': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' }
        },
        'cyan-pulse': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(6, 182, 212, 0.2)' },
          '50%': { boxShadow: '0 0 20px rgba(6, 182, 212, 0.65)' }
        },
        'red-pulse': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(239, 68, 68, 0.2)', borderColor: 'rgba(239, 68, 68, 0.3)' },
          '50%': { boxShadow: '0 0 22px rgba(239, 68, 68, 0.75)', borderColor: 'rgba(239, 68, 68, 1)' }
        },
        'floating': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' }
        }
      }
    },
  },
  plugins: [],
}
