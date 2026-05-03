#!/usr/bin/env node
/**
 * Render PWA icons (and a small favicon) from public/icon.svg.
 * Idempotent: skips work when outputs are newer than the source SVG.
 */

import { mkdirSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const src = join(root, 'public', 'icon.svg');
const outDir = join(root, 'public', 'icons');

const targets = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'icon-512-maskable.png', size: 512, padding: 0.1 },
  { file: 'icon-180.png', size: 180 },
  // 1024×1024 master used as the iOS App Icon (Xcode generates the
  // smaller variants automatically). Drop into
  // ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png
  // after `npx cap add ios`. See ios-templates/AppIcon.appiconset.Contents.json.
  { file: 'AppIcon-1024.png', size: 1024 },
];

if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

const svg = readFileSync(src);
const srcMtime = statSync(src).mtimeMs;

let regenerated = 0;
for (const { file, size, padding = 0 } of targets) {
  const outPath = join(outDir, file);
  if (existsSync(outPath) && statSync(outPath).mtimeMs > srcMtime) continue;

  let pipeline = sharp(svg).resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });

  if (padding > 0) {
    const inner = Math.round(size * (1 - padding * 2));
    pipeline = sharp(svg)
      .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .extend({
        top: Math.round(size * padding),
        bottom: Math.round(size * padding),
        left: Math.round(size * padding),
        right: Math.round(size * padding),
        background: { r: 14, g: 165, b: 233, alpha: 1 },
      });
  }

  await pipeline.png().toFile(outPath);
  console.log(`[generate-icons] wrote ${outPath}`);
  regenerated++;
}

// Favicon: 32px PNG renamed; modern browsers accept PNG-as-favicon, and
// shipping a real .ico would just bloat the bundle for marginal gain.
const faviconOut = join(root, 'public', 'favicon.ico');
if (!existsSync(faviconOut) || statSync(faviconOut).mtimeMs <= srcMtime) {
  const buf = await sharp(svg).resize(32, 32).png().toBuffer();
  writeFileSync(faviconOut, buf);
  console.log(`[generate-icons] wrote ${faviconOut}`);
  regenerated++;
}

if (regenerated === 0) console.log('[generate-icons] up to date');
