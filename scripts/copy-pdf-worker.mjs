#!/usr/bin/env node
/**
 * Copy pdfjs-dist's worker into public/ so the static export can serve it
 * at /pdf.worker.min.mjs. Runs as a `prebuild` and `predev` step.
 */

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const candidates = [
  'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
  'node_modules/pdfjs-dist/build/pdf.worker.mjs',
];

const destDir = join(root, 'public');
const dest = join(destDir, 'pdf.worker.min.mjs');

if (!existsSync(destDir)) mkdirSync(destDir, { recursive: true });

for (const candidate of candidates) {
  const src = join(root, candidate);
  if (existsSync(src)) {
    copyFileSync(src, dest);
    console.log(`[copy-pdf-worker] copied ${candidate} -> public/pdf.worker.min.mjs`);
    process.exit(0);
  }
}

console.error('[copy-pdf-worker] could not find a pdfjs worker in node_modules');
process.exit(1);
