import type { Page } from '@playwright/test';

/**
 * Pre-seed localStorage so the first-run disclaimer modal never renders
 * for this page. The modal hydrates client-side from localStorage; if a
 * test races the hydration it can click "Terms" *underneath* the modal
 * overlay and time out. This eliminates that race entirely.
 *
 * Call before `page.goto('/')`.
 */
export async function seedDisclaimer(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.setItem('logbook-disclaimer-acknowledged', '1');
  });
}
