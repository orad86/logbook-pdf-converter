#!/usr/bin/env node
/**
 * Render public/sw.js from public/sw.template.js, substituting the
 * cache name with `${version}-${gitSha}`. Runs at predev/prebuild so
 * deploys automatically invalidate previously-cached PWA shells.
 */

import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const version = pkg.version ?? '0.0.0';

let sha = 'nogit';
try {
  sha = execSync('git rev-parse --short HEAD', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] })
    .toString()
    .trim();
} catch {
  // not a git repo / git not installed: fall back to a timestamp
  sha = `t${Date.now().toString(36)}`;
}

const cacheName = `logbook-pdf-${version}-${sha}`;
const template = readFileSync(join(root, 'public', 'sw.template.js'), 'utf8');
const out = template.replaceAll('__CACHE_NAME__', cacheName);
writeFileSync(join(root, 'public', 'sw.js'), out);
console.log(`[build-sw] wrote public/sw.js with cache name '${cacheName}'`);
