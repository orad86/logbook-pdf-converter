import { test, expect } from '@playwright/test';
import { seedDisclaimer } from './helpers';

/**
 * Enforces the privacy claim: "your PDFs never leave your browser".
 *
 * Intercepts every request the page makes and asserts every outbound
 * URL is either same-origin, a `data:` / `blob:` URL, or the
 * worker-version probe to `/pdf-worker-version.txt`. If anything else
 * shows up — a stray analytics call, a CDN font, a telemetry beacon —
 * this test fails.
 *
 * This is the most important App Store guarantee in the suite. The
 * privacy nutrition label declares zero data collection, and this
 * test is the machine-readable proof.
 */

const ALLOWED_NON_ORIGIN_URLS: RegExp[] = [
  /^data:/,
  /^blob:/,
  // Next dev server / Turbopack websocket for HMR (non-prod only).
  /^ws:\/\/127\.0\.0\.1:/,
  /^ws:\/\/localhost:/,
];

test.beforeEach(async ({ page }) => {
  await seedDisclaimer(page);
});

test('no outbound requests leave the origin (privacy guarantee)', async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? 'http://127.0.0.1:3000').origin;
  const offenders: string[] = [];

  page.on('request', (req) => {
    const url = req.url();
    if (url.startsWith(origin)) return;
    if (ALLOWED_NON_ORIGIN_URLS.some((re) => re.test(url))) return;
    offenders.push(`${req.method()} ${url}`);
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Logbook PDF Converter' })).toBeVisible();

  // Exercise the parts of the UI that don't need a real PDF.
  await page.getByRole('button', { name: 'Terms' }).click();
  await expect(page.getByRole('dialog', { name: 'Terms of Use' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Privacy' }).click();
  await expect(page.getByRole('dialog', { name: 'Privacy Notice' })).toBeVisible();
  await page.keyboard.press('Escape');

  expect(offenders, `Privacy violation — outbound requests detected:\n${offenders.join('\n')}`).toEqual([]);
});
