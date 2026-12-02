#!/usr/bin/env node
/**
 * Generate the App Store screenshot set.
 *
 * Renders the built static bundle (`out/`) — byte-for-byte the same bundle
 * that ships inside the Capacitor iOS shell — in Playwright's WebKit at the
 * exact pixel dimensions App Store Connect requires, and drives it through
 * the frames listed in docs/APP_STORE_LISTING.md §8.
 *
 * WebKit, not Chromium: it is the same engine family as the WKWebView the
 * iOS app runs in, so type rendering and layout match what a device shows.
 *
 * Why not capture the simulator directly? Every frame past the first needs a
 * parsed PDF, which on device means driving the iOS document picker — native
 * UI that simctl cannot tap without a full XCUITest harness. Playwright can
 * drive the whole flow from a real file input, so the captures show real
 * parsed output rather than mocked state. The simulator is still the right
 * tool for checking the native shell; see docs/IOS.md.
 *
 * Content comes from design/sample-logbook.pdf (scripts/generate-sample-pdf.mjs)
 * — synthetic crew, registrations and routes. No real pilot data, ever.
 *
 * Usage:
 *   npm run screenshots    # builds first, then shoots
 *
 * Output: design/screenshots/<device>/NN-name.png — gitignored. Regenerate
 * before every submission rather than trusting a committed set; the previous
 * one silently went stale through a whole redesign.
 */

import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { webkit, devices } from '@playwright/test';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = resolve(repo, 'out');
const SAMPLE_PDF = resolve(repo, 'design/sample-logbook.pdf');
// `--readme` shoots one desktop set into docs/images/ (committed, used by
// README.md) instead of the gitignored App Store sets.
const README_MODE = process.argv.includes('--readme');
const SHOTS_DIR = resolve(repo, README_MODE ? 'docs/images' : 'design/screenshots');
const PORT = 4599;

/**
 * Device matrices. Viewport is in CSS points; viewport x scale has to land
 * exactly on a size App Store Connect accepts, or the upload is rejected with
 * no useful message. The run prints the computed pixel size for each target —
 * check it against docs/APP_STORE_LISTING.md §8 before uploading.
 *
 *   iPhone 15 Pro Max  430 x 932  @3  ->  1290 x 2796   (6.9" / 6.7" slot)
 *   iPad Pro 13-inch  1032 x 1376 @2  ->  2064 x 2752   (13" iPad slot)
 */
const TARGETS = [
  {
    dir: 'iphone-6.9',
    label: 'iPhone 15 Pro Max',
    viewport: { width: 430, height: 932 },
    scale: 3,
    isMobile: true,
  },
  {
    dir: 'ipad-13',
    label: 'iPad Pro 13-inch',
    viewport: { width: 1032, height: 1376 },
    scale: 2,
    isMobile: false,
  },
];

const DESKTOP_TARGET = {
  dir: '.',
  label: 'Desktop 1280x800',
  viewport: { width: 1280, height: 800 },
  scale: 2,
  isMobile: false,
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

/** Static file server over `out/`, mirroring the export's trailingSlash layout. */
function serve(root, port) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    let file = join(root, decodeURIComponent(url.pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

/** Settle: fonts loaded and any entrance animation finished. */
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
}

async function capture(page, target, index, name) {
  const dir = join(SHOTS_DIR, target.dir);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${String(index).padStart(2, '0')}-${name}.png`);
  await settle(page);
  await page.screenshot({ path: file });
  console.log(`  ${target.dir}/${String(index).padStart(2, '0')}-${name}.png`);
}

async function shootTarget(browser, target) {
  console.log(`[screenshots] ${target.label} → ${target.viewport.width * target.scale}x${target.viewport.height * target.scale}`);

  const context = await browser.newContext({
    viewport: target.viewport,
    deviceScaleFactor: target.scale,
    isMobile: target.isMobile,
    hasTouch: target.isMobile,
    userAgent: target.isMobile ? devices['iPhone 13 Pro Max'].userAgent : undefined,
    // The first-run disclaimer would sit over every frame.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: `http://127.0.0.1:${PORT}`,
          localStorage: [{ name: 'logbook-disclaimer-acknowledged', value: '1' }],
        },
      ],
    },
  });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });

  // 1. Clean home: wordmark, the plate dropzone, footer.
  await capture(page, target, 1, 'dropzone');

  // 2. Post-parse preview. A real parse of a real (synthetic) PDF.
  await page.setInputFiles('input[type="file"]', SAMPLE_PDF);
  await page.waitForSelector('table', { timeout: 30_000 });
  const rows = await page.locator('tbody tr').count();
  if (rows === 0) throw new Error('sample PDF parsed to zero legs — screenshots would be empty');
  console.log(`  parsed ${rows} legs`);
  await capture(page, target, 2, 'preview-table');

  // 3. Export bar: profile picker + the Download call to action.
  //
  // docs/APP_STORE_LISTING.md §8 asks for the profile <select> *open* here.
  // That is not capturable: iOS and macOS render select popovers as native
  // windows outside the page, so a page screenshot shows the closed control
  // either way. The bar itself carries the same message — seven profiles in
  // the picker, one button to download.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await capture(page, target, 3, 'export-menu');

  // 4. Column mapper, open on the default profile.
  await page.getByRole('button', { name: /Customize columns/i }).click();
  await page.waitForSelector('[role="dialog"]');
  await capture(page, target, 4, 'column-mapper');
  await page.keyboard.press('Escape');
  await page.waitForSelector('[role="dialog"]', { state: 'detached' });

  // 5. The privacy promise, which is the product's main claim.
  await page.getByRole('button', { name: 'Privacy' }).click();
  await page.waitForSelector('[role="dialog"]');
  await capture(page, target, 5, 'privacy');

  await context.close();
}

if (!existsSync(OUT_DIR)) {
  console.error('out/ not found. Run `npm run build` (or `npm run ios:prepare`) first.');
  process.exit(1);
}
if (!existsSync(SAMPLE_PDF)) {
  // Derived and deterministic, so just make it rather than failing.
  console.log('[screenshots] sample PDF missing — generating it');
  const gen = spawnSync(process.execPath, [resolve(repo, 'scripts/generate-sample-pdf.mjs')], {
    stdio: 'inherit',
  });
  if (gen.status !== 0) process.exit(gen.status ?? 1);
}

const server = await serve(OUT_DIR, PORT);
const browser = await webkit.launch();
try {
  // Regenerate from scratch so a renamed frame cannot leave a stale file
  // behind to be uploaded by mistake.
  // (docs/images/ is a real docs folder, so only the App Store dir is wiped.)
  if (!README_MODE) rmSync(SHOTS_DIR, { recursive: true, force: true });
  for (const target of README_MODE ? [DESKTOP_TARGET] : TARGETS) await shootTarget(browser, target);
  console.log(`\n[screenshots] done → ${README_MODE ? 'docs/images/' : 'design/screenshots/'}`);
} finally {
  await browser.close();
  server.close();
}
