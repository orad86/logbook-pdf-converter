#!/usr/bin/env node
/**
 * Keep src/lib/version.ts's APP_VERSION in lock-step with package.json.
 * Runs at predev/prebuild. MODEL_VERSION stays separate (it has its own
 * SemVer policy — see docs/MODEL.md).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const version = pkg.version ?? '0.0.0';

const target = join(root, 'src', 'lib', 'version.ts');
const current = readFileSync(target, 'utf8');
const next = current.replace(/(export const APP_VERSION = ')([^']+)(';)/, `$1${version}$3`);

if (next !== current) {
  writeFileSync(target, next);
  console.log(`[sync-version] APP_VERSION → ${version}`);
} else {
  console.log(`[sync-version] APP_VERSION already ${version}`);
}
