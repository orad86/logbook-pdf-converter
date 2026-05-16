#!/usr/bin/env node
/**
 * Idempotent: prepare the iOS Capacitor project for an App Store archive.
 *
 * What it does:
 *   1. `next build` (static export → `out/`)
 *   2. `npx cap copy ios` (sync `out/` into the iOS bundle)
 *   3. Copy `ios-templates/PrivacyInfo.xcprivacy` into the bundle
 *      (Apple requires the privacy manifest since May 2024).
 *   4. Merge keys from `ios-templates/Info.plist.additions.xml` into
 *      `ios/App/App/Info.plist` via `plutil`. Each key is upserted —
 *      running the script twice doesn't duplicate entries.
 *   5. Copy the 1024×1024 master icon into the Xcode AppIcon set.
 *
 * Prerequisites the maintainer runs once on a Mac:
 *   npx cap add ios
 * After that, `npm run ios:prepare` is the only command needed before
 * each Xcode archive.
 *
 * Safe to run from any machine: if `ios/` doesn't exist, the script
 * prints the next step and exits cleanly.
 */

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const iosRoot = resolve(repo, 'ios');
const appRoot = resolve(iosRoot, 'App/App');
const infoPlist = resolve(appRoot, 'Info.plist');
const privacyDest = resolve(appRoot, 'PrivacyInfo.xcprivacy');
const privacySrc = resolve(repo, 'ios-templates/PrivacyInfo.xcprivacy');
const iconSrc = resolve(repo, 'public/icons/AppIcon-1024.png');
const appIconSet = resolve(appRoot, 'Assets.xcassets/AppIcon.appiconset');
const appIconDest = resolve(appIconSet, 'AppIcon-1024.png');

function run(cmd, args) {
  console.log(`> ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: repo, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

if (!existsSync(iosRoot)) {
  console.error(
    [
      '',
      'ios/ directory not found. Run this on a Mac with Xcode installed:',
      '  npx cap add ios',
      'Then re-run `npm run ios:prepare`.',
      '',
      'See docs/APP_STORE_SUBMISSION.md for the full walkthrough.',
    ].join('\n'),
  );
  process.exit(1);
}

// --- 1 + 2: build & copy ---------------------------------------------------
run('npm', ['run', 'build']);
run('npx', ['cap', 'copy', 'ios']);

// --- 3: privacy manifest ---------------------------------------------------
if (existsSync(privacySrc)) {
  copyFileSync(privacySrc, privacyDest);
  console.log(`[ios-prepare] copied PrivacyInfo.xcprivacy → ${privacyDest.replace(repo + '/', '')}`);
} else {
  console.warn('[ios-prepare] WARNING: ios-templates/PrivacyInfo.xcprivacy missing — App Store will reject without it');
}

// --- 4: Info.plist key upserts --------------------------------------------
// `plutil -insert` fails if the key exists; `plutil -replace` only works
// if it does. We try -insert first, fall back to -replace on failure.
// Each entry: [keyPath, type, value]. Use `plutil -type xml1` form.
const plistKeys = [
  ['ITSAppUsesNonExemptEncryption', 'bool', 'NO'],
  ['CFBundleDisplayName', 'string', 'Logbook PDF'],
  ['UIRequiresFullScreen', 'bool', 'YES'],
  ['UIFileSharingEnabled', 'bool', 'YES'],
  ['LSSupportsOpeningDocumentsInPlace', 'bool', 'YES'],
  ['UIStatusBarStyle', 'string', 'UIStatusBarStyleLightContent'],
  ['UIViewControllerBasedStatusBarAppearance', 'bool', 'NO'],
];

function upsertPlistKey(key, type, value) {
  const insert = spawnSync('plutil', ['-insert', key, `-${type}`, value, infoPlist]);
  if (insert.status === 0) {
    console.log(`[ios-prepare] Info.plist: inserted ${key}`);
    return;
  }
  const replace = spawnSync('plutil', ['-replace', key, `-${type}`, value, infoPlist]);
  if (replace.status === 0) {
    console.log(`[ios-prepare] Info.plist: refreshed ${key}`);
    return;
  }
  console.error(`[ios-prepare] ERROR: failed to set ${key} (${insert.stderr ?? ''} ${replace.stderr ?? ''})`);
  process.exitCode = 1;
}

if (existsSync(infoPlist)) {
  for (const [key, type, value] of plistKeys) {
    upsertPlistKey(key, type, value);
  }
} else {
  console.warn(`[ios-prepare] WARNING: ${infoPlist} not found — skipping plist merge`);
}

// --- 5: AppIcon (1024) -----------------------------------------------------
if (existsSync(iconSrc) && existsSync(appIconSet)) {
  copyFileSync(iconSrc, appIconDest);
  console.log(`[ios-prepare] copied AppIcon-1024.png → ${appIconDest.replace(repo + '/', '')}`);
} else if (!existsSync(iconSrc)) {
  console.warn(`[ios-prepare] WARNING: ${iconSrc} not found — run \`npm run icons\` first`);
  process.exitCode = 1;
}

console.log('\n[ios-prepare] done. Next:');
console.log('  1. open ios/App/App.xcworkspace');
console.log('  2. set Team in Signing & Capabilities');
console.log('  3. Product → Archive → Distribute App → App Store Connect');
console.log('See docs/APP_STORE_SUBMISSION.md for the full runbook.');
void mkdirSync;
