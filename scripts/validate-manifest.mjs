#!/usr/bin/env node
/**
 * Validates `public/manifest.webmanifest` against the requirements
 * Apple's iOS WebKit and the Web App Manifest spec both care about:
 *
 *   - Required string fields are present and non-empty.
 *   - `start_url` and `scope` are same-origin paths.
 *   - Every icon referenced exists on disk and has a non-zero size.
 *   - At least one icon is `192x192` and one is `512x512` (PWA minimums).
 *   - At least one icon has `purpose: maskable` (Android adaptive icon).
 *
 * Run as part of CI. Non-zero exit on any failure.
 */

import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const manifestPath = join(root, 'public', 'manifest.webmanifest');

function fail(msg) {
  console.error(`[validate-manifest] ✗ ${msg}`);
  process.exitCode = 1;
}

const raw = readFileSync(manifestPath, 'utf8');
let manifest;
try {
  manifest = JSON.parse(raw);
} catch (e) {
  fail(`manifest is not valid JSON: ${e.message}`);
  process.exit(1);
}

const requiredStrings = ['name', 'short_name', 'start_url', 'scope', 'display'];
for (const key of requiredStrings) {
  if (typeof manifest[key] !== 'string' || manifest[key].length === 0) {
    fail(`missing or empty required field: ${key}`);
  }
}

if (manifest.start_url && !manifest.start_url.startsWith('/')) {
  fail(`start_url must be a same-origin path, got ${manifest.start_url}`);
}
if (manifest.scope && !manifest.scope.startsWith('/')) {
  fail(`scope must be a same-origin path, got ${manifest.scope}`);
}

const icons = Array.isArray(manifest.icons) ? manifest.icons : [];
if (icons.length === 0) {
  fail('icons[] must contain at least one entry');
}

let has192 = false;
let has512 = false;
let hasMaskable = false;
for (const icon of icons) {
  if (typeof icon.src !== 'string') {
    fail(`icon entry missing src: ${JSON.stringify(icon)}`);
    continue;
  }
  const rel = icon.src.replace(/^\//, '');
  const filePath = join(root, 'public', rel);
  try {
    const stat = statSync(filePath);
    if (stat.size === 0) fail(`icon file is empty: ${icon.src}`);
  } catch {
    fail(`icon file not found on disk: ${icon.src}`);
  }
  const sizes = String(icon.sizes ?? '');
  if (sizes.includes('192x192')) has192 = true;
  if (sizes.includes('512x512')) has512 = true;
  if (String(icon.purpose ?? '').includes('maskable')) hasMaskable = true;
}

if (!has192) fail('no 192×192 PNG icon (required by PWA install criteria)');
if (!has512) fail('no 512×512 PNG icon (required by PWA install criteria)');
if (!hasMaskable) fail('no maskable icon (required for Android adaptive icons)');

if (process.exitCode) {
  console.error('[validate-manifest] FAILED');
} else {
  console.log('[validate-manifest] ✓ manifest is valid');
}
