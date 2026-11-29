import { defineConfig } from '@playwright/test'

// Viewports matchen de Figma-frames exact: mobiel 390x844, laptop 1600x900 (zie opdracht).
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
  },
  projects: [
    {
      name: 'mobiel',
      use: { viewport: { width: 390, height: 844 } },
    },
    {
      name: 'laptop',
      use: { viewport: { width: 1600, height: 900 } },
    },
  ],
  webServer: {
    command: 'npm run dev',
    cwd: '../frontend',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
})
