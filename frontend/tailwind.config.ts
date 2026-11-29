import type { Config } from 'tailwindcss'

// Design tokens uit Figma-collectie "Coach Atleet" (get_variable_defs).
// `accent-dark` komt in het Figma-bestand nergens geverfd voor (zie CLAUDE.md) —
// hier afgeleid als ~15% donkerder dan `accent`, tot een scherm het echte token nodig heeft.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#f4f3ef',
        ink: '#15171a',
        'ink-2': '#22252a',
        'ink-3': '#33373d',
        card: '#ffffff',
        accent: '#c8441f',
        'accent-dark': '#aa3a1a',
        'accent-soft': '#fce9e2',
        'accent-text': '#7a2710',
        'accent-light': '#f0a68c',
        success: '#2f6b3f',
        'success-soft': '#e1efe4',
        'success-text': '#22502f',
        muted: '#5f6368',
        'muted-2': '#4a4e54',
        'on-dark-muted': '#b9bcc2',
        line: '#e2e0d9',
        divider: '#efede7',
        chip: '#e8e6e0',
        subtle: '#edece8',
        border: '#d5d3cc',
        white: '#ffffff',
        overlay: '#3a3c40',
        'warn-soft': '#fff1cc',
        'warn-line': '#e0b44c',
        note: '#fff6d6',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        heading: ['"Space Grotesk"', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config
