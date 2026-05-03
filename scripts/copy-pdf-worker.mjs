#!/usr/bin/env node
/**
 * Copy pdfjs-dist's worker into public/ at a version-stamped path so
 * old service-worker caches can never serve a wrong-version worker
 * (which would trigger pdfjs's strict 'API does not match Worker
 * version' check at runtime).
 *
 * Outputs:
 *   public/pdf.worker.<pdfjs-version>.mjs
 *   public/pdf-worker-version.txt   ← read by extract-text at runtime
 *
 * Both are gitignored; they regenerate on every predev/prebuild.
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const pdfjsPkg = JSON.parse(readFileSync(join(root, 'node_modules', 'pdfjs-dist', 'package.json'), 'utf8'));
const version = pdfjsPkg.version;

// Use the legacy worker (matches the legacy main entry imported by
// extract-text.ts). The legacy build avoids the ReadableStream-iterator
// path that breaks on older Safari.
const candidates = [
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs',
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs',
];

const destDir = join(root, 'public');
const versionedDest = join(destDir, `pdf.worker.${version}.mjs`);
const legacyDest = join(destDir, 'pdf.worker.min.mjs'); // back-compat for old SW caches
const versionFile = join(destDir, 'pdf-worker-version.txt');

if (!existsSync(destDir)) mkdirSync(destDir, { recursive: true });

let copied = false;
for (const candidate of candidates) {
  const src = join(root, candidate);
  if (existsSync(src)) {
    copyFileSync(src, versionedDest);
    copyFileSync(src, legacyDest);
    writeFileSync(versionFile, version);
    console.log(
      `[copy-pdf-worker] copied ${candidate} -> public/pdf.worker.${version}.mjs (+ legacy alias pdf.worker.min.mjs)`,
    );
    copied = true;
    break;
  }
}

if (!copied) {
  console.error('[copy-pdf-worker] could not find a pdfjs worker in node_modules');
  process.exit(1);
}
