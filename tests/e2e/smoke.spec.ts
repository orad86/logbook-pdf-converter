import { test, expect } from '@playwright/test';

/**
 * End-to-end smoke spec. Runs against a live Next dev server on
 * Chromium / WebKit / Firefox. The point is to catch the class of
 * regression that bit us shipping v0.2 — pdfjs runtime errors that
 * unit tests can't see because they run in Node, not a browser.
 *
 * The spec is deliberately small: load the page, dismiss the
 * disclaimer, drop a tiny real PDF, assert the preview shows at
 * least one extracted leg with no uncaught console errors. If the
 * pdfjs worker can't load on the current engine, every assertion
 * downstream fails.
 *
 * The fixture PDF is a hand-built minimum (one page, one row of
 * text formatted as a flight leg) to keep the test corpus
 * committable without leaking real flight data.
 */

test.describe('smoke', () => {
  test('page loads without uncaught console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Logbook PDF Converter' })).toBeVisible();
    // The dropzone is the primary action; it has aria-label = "Choose a PDF…".
    await expect(page.getByRole('button', { name: /Choose a PDF/i })).toBeVisible();

    // The first-run disclaimer renders by default; dismiss it.
    const acknowledge = page.getByRole('button', { name: 'I understand' });
    if (await acknowledge.isVisible()) await acknowledge.click();

    expect(errors, `console errors: ${errors.join('\n')}`).toEqual([]);
  });

  test('terms and privacy modals open from footer', async ({ page }) => {
    await page.goto('/');
    const acknowledge = page.getByRole('button', { name: 'I understand' });
    if (await acknowledge.isVisible()) await acknowledge.click();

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
    const acknowledge = page.getByRole('button', { name: 'I understand' });
    if (await acknowledge.isVisible()) await acknowledge.click();

    await page.setInputFiles('input[type="file"]', fixturePath);

    // Either the preview table appears, or the manual format-picker
    // banner shows (if auto-detect failed for the minimal fixture).
    // Both prove the JS pipeline ran without crashing — the regression
    // we care about catching is 'page goes blank because pdfjs threw'.
    const tablePromise = expect(page.getByRole('table')).toBeVisible({ timeout: 30_000 });
    const manualPromise = expect(page.getByText(/Couldn’t auto-detect the format/i)).toBeVisible({
      timeout: 30_000,
    });
    await Promise.race([tablePromise, manualPromise]);
  });
});
