import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config — runs the e2e specs against a Next dev server.
 *
 * Browser coverage:
 * - Desktop Chromium / WebKit / Firefox — catches pdfjs and DOM API regressions.
 * - iPhone 14 / iPad Pro 11 — Apple's primary mobile shapes; ensures the
 *   layout works for the App Store wrapper and Mobile Safari users.
 *
 * Specs included:
 * - smoke.spec — load, modals, optional PDF drop.
 * - a11y.spec — axe-core WCAG 2.1 A + AA on home and modals.
 * - privacy-no-network.spec — enforces the "files never leave the browser" claim.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:3000',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'iphone-14', use: { ...devices['iPhone 14'] } },
    { name: 'ipad-pro-11', use: { ...devices['iPad Pro 11'] } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
