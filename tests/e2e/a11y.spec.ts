import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { seedDisclaimer } from './helpers';

/**
 * Accessibility audit. Asserts zero critical/serious WCAG 2.1 A + AA
 * violations on the home page and inside each modal dialog. Apple's
 * App Store accessibility nutrition label is driven by this surface;
 * the same rules apply in browsers.
 *
 * Notes on coverage:
 * - axe runs the active configuration plus `wcag2a, wcag2aa, wcag21a, wcag21aa`.
 * - We exclude `.next` build-time elements (none in the rendered DOM in production).
 * - The disclaimer modal is pre-dismissed so the test scope is the real app UI.
 */

test.beforeEach(async ({ page }) => {
  await seedDisclaimer(page);
});

async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(
    blocking,
    `${label} accessibility violations:\n` +
      blocking.map((v) => `- ${v.id} (${v.impact}): ${v.help}`).join('\n'),
  ).toEqual([]);
}

test.describe('accessibility (axe)', () => {
  test('home page has no critical or serious WCAG violations', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Logbook PDF Converter' })).toBeVisible();
    await expectNoViolations(page, 'home page');
  });

  test('Terms of Use modal has no critical or serious WCAG violations', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Terms' }).click();
    await expect(page.getByRole('dialog', { name: 'Terms of Use' })).toBeVisible();
    await expectNoViolations(page, 'Terms modal');
  });

  test('Privacy Notice modal has no critical or serious WCAG violations', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Privacy' }).click();
    await expect(page.getByRole('dialog', { name: 'Privacy Notice' })).toBeVisible();
    await expectNoViolations(page, 'Privacy modal');
  });
});
