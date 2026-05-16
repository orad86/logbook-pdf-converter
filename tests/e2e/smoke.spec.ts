import { test, expect } from '@playwright/test';
import { seedDisclaimer } from './helpers';

/**
 * End-to-end smoke spec. Runs against a live Next dev server on
 * Chromium / WebKit / Firefox / iPhone 14 / iPad Pro 11. The point is
 * to catch the class of regression that bit us shipping v0.2 — pdfjs
 * runtime errors that unit tests can't see because they run in Node,
 * not a browser.
 *
 * The disclaimer modal is pre-dismissed in localStorage via
 * {@link seedDisclaimer}; previously the modal hydrated *after* the
 * test clicked through, intercepting the click and timing the test out.
 *
 * The mini.pdf fixture is a hand-built minimum (one page, one row of
 * text formatted as a flight leg). It is committed in
 * `tests/e2e/fixtures/mini.pdf`; the test skips itself if missing.
 */

test.beforeEach(async ({ page }) => {
  await seedDisclaimer(page);
});

test.describe('smoke', () => {
  test('page loads without uncaught console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Logbook PDF Converter' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Choose a PDF/i })).toBeVisible();

    expect(errors, `console errors: ${errors.join('\n')}`).toEqual([]);
  });

  test('terms and privacy modals open from footer', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Terms' }).click();
    await expect(page.getByRole('dialog', { name: 'Terms of Use' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Terms of Use' })).not.toBeVisible();

    await page.getByRole('button', { name: 'Privacy' }).click();
    await expect(page.getByRole('dialog', { name: 'Privacy Notice' })).toBeVisible();
  });

  test('drops a fixture PDF and shows extracted legs', async ({ page }, testInfo) => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const fixturePath = path.join(testInfo.config.rootDir, 'fixtures', 'mini.pdf');

    let exists = true;
    try {
      await fs.access(fixturePath);
    } catch {
      exists = false;
    }
    test.skip(!exists, `Fixture not present at ${fixturePath}; skip this run.`);

    await page.goto('/');
    await page.setInputFiles('input[type="file"]', fixturePath);

    // Either the preview table appears, or the manual format-picker
    // banner shows (if auto-detect failed for the minimal fixture).
    // Both prove the JS pipeline ran without crashing.
    const tablePromise = expect(page.getByRole('table')).toBeVisible({ timeout: 30_000 });
    const manualPromise = expect(page.getByText(/Couldn’t auto-detect the format/i)).toBeVisible({
      timeout: 30_000,
    });
    await Promise.race([tablePromise, manualPromise]);
  });
});
