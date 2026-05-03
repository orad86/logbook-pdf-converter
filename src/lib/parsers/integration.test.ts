/**
 * End-to-end integration tests against real PDFs.
 *
 * Reads any *.pdf from `tests/fixtures/private/` (gitignored, kept
 * locally by the maintainer), runs the production pipeline on each
 * file, and asserts the result is structurally sound.
 *
 * The suite is skipped cleanly when no fixture is present, so CI
 * (which doesn't have the redacted PDFs) stays green.
 *
 * pdfjs-dist 5 ships a `legacy/build/pdf.mjs` entry that runs without
 * a Worker — that's the entry point we use here. Production runs the
 * regular browser worker. Both share the same parsing core; the
 * legacy entry is purely for Node-side test execution.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { bucketRows, type PdfPage, type PdfTextItem, type PdfDocument } from '@/lib/pdf/extract-text';
import { genericLogbook } from './generic-logbook';

const FIXTURE_DIR = join(__dirname, '../../../tests/fixtures/private');

function pdfFiles(): string[] {
  try {
    return readdirSync(FIXTURE_DIR)
      .filter((f) => f.toLowerCase().endsWith('.pdf'))
      .map((f) => join(FIXTURE_DIR, f))
      .filter((p) => statSync(p).isFile());
  } catch {
    return [];
  }
}

interface PdfjsTextItem {
  str: string;
  width: number;
  height: number;
  transform: [number, number, number, number, number, number];
}

async function loadDoc(buf: ArrayBuffer, fileName: string): Promise<PdfDocument> {
  // Use the legacy entry point: it runs without a Worker, which makes
  // it Node-friendly. Same parsing core as production.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs' as string);
  const doc = await pdfjs.getDocument({ data: buf, isEvalSupported: false }).promise;

  const pages: PdfPage[] = [];
  const textParts: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();

    const items: PdfTextItem[] = (content.items as PdfjsTextItem[]).map((it) => {
      const [a, , , d, e, f] = it.transform;
      const fontSize = Math.hypot(a ?? 0, d ?? 0) || (d ?? 0);
      return { str: it.str, x: e ?? 0, y: f ?? 0, width: it.width, height: it.height, fontSize };
    });

    pages.push({ pageNumber: i, width: viewport.width, height: viewport.height, items });
    textParts.push(items.map((it) => it.str).join(' '));
  }

  return { fileName, numPages: doc.numPages, pages, fullText: textParts.join('\n') };
}

const files = pdfFiles();

describe.skipIf(files.length === 0)('integration: real PDFs in tests/fixtures/private/', () => {
  it.each(files.map((f) => [f]))('parses %s without throwing', async (file) => {
    const buf = readFileSync(file);
    const doc = await loadDoc(
      buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
      file,
    );
    expect(doc.numPages).toBeGreaterThan(0);

    // bucketRows should produce at least one row on every page
    for (const page of doc.pages) {
      const rows = bucketRows(page.items);
      expect(rows.length).toBeGreaterThan(0);
    }

    const result = genericLogbook.parse(doc);
    expect(result.legs.length).toBeGreaterThan(0);
    for (const leg of result.legs) {
      expect(leg.totalTime).toMatch(/^\d{1,2}:\d{2}$/);
      expect(leg.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

// Always-emit suite so the runner reports something even when no
// fixtures are present.
describe('integration: skip note', () => {
  it.skipIf(files.length > 0)('skipped (no PDFs in tests/fixtures/private/)', () => {
    expect(files.length).toBe(0);
  });
});
