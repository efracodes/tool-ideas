import { defineConfig, devices } from '@playwright/test'
import { TOOL } from './src/tool'

const baseURL = `http://localhost:4173${TOOL.base}`
const isCI = !!process.env.CI
// Locally it uses the Chrome already installed; CI downloads both engines.
const chrome = { ...devices['Desktop Chrome'], channel: isCI ? undefined : 'chrome' }

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // Each test starts its own Postgres, which takes seconds when several share the CPU.
  workers: 2,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  forbidOnly: isCI,
  use: { baseURL, locale: 'es', timezoneId: 'UTC' },
  projects: process.env.SCREENSHOTS
    ? [{ name: 'screenshots', testMatch: 'screenshots.ts', use: { ...chrome, viewport: { width: 1280, height: 760 } } }]
    : [
        { name: 'chromium', use: chrome },
        ...(isCI ? [{ name: 'webkit', use: devices['Desktop Safari'], grepInvert: /@chromium/ }] : []),
      ],
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: baseURL, reuseExistingServer: false },
})
