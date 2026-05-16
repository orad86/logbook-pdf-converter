#!/usr/bin/env node
/**
 * Pre-submission preflight. Run before each `Product → Archive` in
 * Xcode. Exits non-zero with a concrete list of missing items so the
 * maintainer knows exactly what to fix.
 *
 * Checks:
 *   - ios/ exists (otherwise: run `npx cap add ios` first).
 *   - PrivacyInfo.xcprivacy present in the bundle.
 *   - Info.plist contains the required keys (export compliance, display
 *     name, file sharing).
 *   - All icon sizes rendered to public/icons/.
 *   - capacitor.config.ts appId matches Info.plist CFBundleIdentifier.
 *
 * Skip-friendly: if `ios/` is absent the only failure is "run cap add
 * ios first"; the icon / source-tree checks still run so the user can
 * regenerate icons offline before getting to the Mac.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const problems = [];
function fail(msg) {
  problems.push(msg);
}
function ok(msg) {
  console.log(`  ✓ ${msg}`);
}

console.log('[check:submission] App Store submission preflight');

// --- Capacitor config ------------------------------------------------------
const capCfg = readFileSync(resolve(repo, 'capacitor.config.ts'), 'utf8');
const appIdMatch = capCfg.match(/appId:\s*'([^']+)'/);
const expectedAppId = appIdMatch?.[1];
if (!expectedAppId) fail('capacitor.config.ts: appId not found');
else ok(`capacitor.config.ts appId = ${expectedAppId}`);

// --- Source-tree icon checks (work without ios/) --------------------------
const requiredIcons = [
  ['public/icons/AppIcon-1024.png', 1024],
  ['public/icons/icon-512.png', 512],
  ['public/icons/icon-512-maskable.png', 512],
  ['public/icons/icon-192.png', 192],
  ['public/icons/icon-180.png', 180],
  ['public/favicon.ico', null],
];
for (const [rel] of requiredIcons) {
  const p = resolve(repo, rel);
  if (!existsSync(p)) {
    fail(`icon missing: ${rel}  (run \`npm run icons\`)`);
    continue;
  }
  if (statSync(p).size === 0) {
    fail(`icon is empty: ${rel}`);
    continue;
  }
  ok(`icon present: ${rel}`);
}

// --- iOS project checks ----------------------------------------------------
const iosRoot = resolve(repo, 'ios');
if (!existsSync(iosRoot)) {
  fail('ios/ not found — run `npx cap add ios` on a Mac, then re-run `npm run ios:prepare`');
} else {
  ok('ios/ exists');
  const appRoot = resolve(iosRoot, 'App/App');
  const infoPlist = resolve(appRoot, 'Info.plist');
  const privacy = resolve(appRoot, 'PrivacyInfo.xcprivacy');
  const appIcon = resolve(appRoot, 'Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png');

  if (!existsSync(privacy)) fail(`missing ${privacy.replace(repo + '/', '')} — run \`npm run ios:prepare\``);
  else ok('PrivacyInfo.xcprivacy in bundle');

  if (!existsSync(appIcon)) fail(`missing 1024 icon at ${appIcon.replace(repo + '/', '')}`);
  else ok('AppIcon-1024.png in asset catalogue');

  if (!existsSync(infoPlist)) {
    fail(`missing ${infoPlist.replace(repo + '/', '')}`);
  } else {
    // Required keys + expected values.
    const plistKeys = {
      ITSAppUsesNonExemptEncryption: '0',
      CFBundleDisplayName: 'Logbook PDF',
      UIFileSharingEnabled: '1',
    };
    for (const [key, want] of Object.entries(plistKeys)) {
      const r = spawnSync('plutil', ['-extract', key, 'raw', '-o', '-', infoPlist]);
      if (r.status !== 0) {
        fail(`Info.plist missing key: ${key}`);
        continue;
      }
      const got = String(r.stdout).trim();
      if (got !== want) fail(`Info.plist ${key} = "${got}" (want "${want}")`);
      else ok(`Info.plist ${key} = ${got}`);
    }
    // appId vs CFBundleIdentifier parity
    const bid = spawnSync('plutil', ['-extract', 'CFBundleIdentifier', 'raw', '-o', '-', infoPlist]);
    if (bid.status === 0 && expectedAppId) {
      const got = String(bid.stdout).trim();
      if (got !== expectedAppId)
        fail(`bundle id mismatch: capacitor.config.ts="${expectedAppId}" vs Info.plist="${got}"`);
      else ok(`CFBundleIdentifier = ${got}`);
    }
  }
}

// --- Verdict ---------------------------------------------------------------
if (problems.length === 0) {
  console.log('\n[check:submission] ✓ ready to archive in Xcode');
  process.exit(0);
}
console.error('\n[check:submission] ✗ submission not ready:');
for (const p of problems) console.error(`  - ${p}`);
process.exit(1);
