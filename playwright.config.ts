import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://localhost:4173/tool-ideas/'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Each test starts its own Postgres, which takes seconds when several share the CPU.
  workers: 2,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  forbidOnly: !!process.env.CI,
  use: { baseURL, locale: 'es', timezoneId: 'UTC' },
  projects: [
    // Locally it uses the Chrome already installed; CI downloads both engines.
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' } },
    ...(process.env.CI ? [{ name: 'webkit', use: devices['Desktop Safari'], grepInvert: /@chromium/ }] : []),
  ],
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: baseURL, reuseExistingServer: false },
})
