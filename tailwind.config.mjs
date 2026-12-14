/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#07080C',
        panel: '#0F1117',
        'panel-elevated': '#161923',
        ember: '#E65B1B',
        'ember-bright': '#F97316',
        electric: '#1F5BFF',
        'lime-pill': '#C6E83A',
        primary: '#1F5BFF',
        'primary-dark': '#1748D6',
        'primary-light': '#eff8ff',
        brand: '#2d3e50',
        'brand-dark': '#1f2d3d',
        'dicoding-red': '#e42a19',
        'dicoding-red-light': '#fef3f2',
        secondary: '#7C3AED',
        accent: '#06B6D4',
        background: '#07080C',
        surface: '#0F1117',
        subtle: '#94A3B8',
        'subtle-light': '#1E2433',
        'dark-slate': '#101828',
      },
      fontFamily: {
        display: ['Space Grotesk', 'Plus Jakarta Sans', 'Inter', 'sans-serif'],
        sans: ['Inter', 'Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(0, 0, 0, 0.25)',
        sm: '0 2px 6px 0 rgba(0, 0, 0, 0.35)',
        md: '0 8px 20px -4px rgba(0, 0, 0, 0.45)',
        lg: '0 16px 32px -6px rgba(0, 0, 0, 0.55)',
        xl: '0 24px 48px -10px rgba(0, 0, 0, 0.65)',
        '2xl': '0 30px 60px -12px rgba(0, 0, 0, 0.75)',
        'glow-blue': '0 0 28px -2px rgba(31, 91, 255, 0.45)',
        'glow-ember': '0 0 36px -4px rgba(230, 91, 27, 0.45)',
        'glow-crimson': '0 0 42px -4px rgba(202, 44, 18, 0.55)',
      },
      animation: {
        float: 'float 4.5s ease-in-out infinite',
        'float-slow': 'float 6.5s ease-in-out infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
