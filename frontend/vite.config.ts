import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Coach Atleet',
        short_name: 'Coach Atleet',
        description: 'Atletiek-app voor coaches en atleten',
        theme_color: '#c8441f',
        background_color: '#f4f3ef',
        display: 'standalone',
        start_url: '/',
        // TODO fase 1: echte iconen exporteren uit Figma en hier toevoegen.
        icons: [],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
      },
    }),
  ],
  server: {
    proxy: {
      // Apache serveert de API onder /Jonathan-app/api (zie CLAUDE.md).
      '/api': {
        target: 'http://localhost/Jonathan-app',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
})
