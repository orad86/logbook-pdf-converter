#!/usr/bin/env node
/**
 * Build the static bundle that ships inside the Capacitor iOS shell.
 *
 * The site is already a pure static export (no API routes, no server),
 * so the iOS build is just:
 *   1. `next build` → out/
 *   2. `npx cap copy ios` → copies out/ into the iOS bundle
 *
 * Run `npm run ios:open` afterwards to open Xcode.
 *
 * Prerequisites (one-time, on a Mac with Xcode):
 *   npx cap add ios
 *   cp ios-templates/PrivacyInfo.xcprivacy ios/App/App/PrivacyInfo.xcprivacy
 *   merge ios-templates/Info.plist.additions.xml into ios/App/App/Info.plist
 *   See docs/IOS.md for the full walkthrough.
 */

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function run(cmd, args, env = {}) {
  console.log(`> ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, {
    cwd: repo,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

if (!existsSync(resolve(repo, 'ios'))) {
  console.error(
    'ios/ directory not found. Run `npx cap add ios` first.\n' +
      'See docs/IOS.md for the one-time iOS setup walkthrough.',
  );
  process.exit(1);
}

run('npm', ['run', 'build'], { IOS_BUILD: '1' });
run('npx', ['cap', 'copy', 'ios']);

console.log('\niOS bundle updated. Run `npm run ios:open` to launch Xcode.');
