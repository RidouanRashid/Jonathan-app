import { defineConfig } from '@playwright/test'

// Viewports matchen de Figma-frames exact: mobiel 390x844, laptop 1600x900 (zie opdracht).
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    // Stuurt elke request (page + de page-gebonden `request`-fixture) tegen
    // coach-atleet-test i.p.v. de echte coach-atleet — zie api/index.php. Een los
    // aangemaakte `request.newContext()` deelt dit NIET automatisch en moet 'm expliciet
    // meekrijgen (zie de bestaande tests die dat patroon gebruiken).
    extraHTTPHeaders: { 'X-E2E-Test': '1' },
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
