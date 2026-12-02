/**
 * Client-side PDF text extraction via pdfjs-dist.
 *
 * Returns positioned text items per page so parsers can bucket them by
 * Y-coordinate into rows and sort by X within a row. This is the only
 * file in the repo that talks to pdfjs directly &mdash; everything else
 * works against the {@link PdfPage}/{@link PdfTextItem} types.
 */

// Static import of pdfjs's legacy build. Static so Turbopack resolves
// it at compile time (avoids the runtime async-loader/'module factory
// not available' reconciliation issue that surfaces with dynamic
// imports during HMR). The legacy build still calls
// `for await (const v of readableStream)` inside getTextContent, so we
// avoid that helper and drive streamTextContent() with a reader below.
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface PdfTextItem {
  str: string;
  /** PDF user-space x of the item's baseline-left, in points. */
  x: number;
  /** PDF user-space y of the item's baseline (origin = bottom-left of page). */
  y: number;
  /** Item width in points. */
  width: number;
  /** Item height in points. */
  height: number;
  /** Font size in points. */
  fontSize: number;
}

export interface PdfPage {
  pageNumber: number;
  width: number;
  height: number;
  items: PdfTextItem[];
}

export interface PdfDocument {
  fileName: string;
  numPages: number;
  pages: PdfPage[];
  /** Concatenated plain text of every page, useful for format detection. */
  fullText: string;
}

interface PdfjsTextItem {
  str: string;
  width: number;
  height: number;
  transform: [number, number, number, number, number, number];
}

interface PdfjsViewport {
  width: number;
  height: number;
}

interface PdfjsTextContentChunk {
  items: PdfjsTextItem[];
}

interface PdfjsReadableStreamReader {
  read(): Promise<{ value: PdfjsTextContentChunk | undefined; done: boolean }>;
}

interface PdfjsReadableStream {
  getReader(): PdfjsReadableStreamReader;
}

interface PdfjsPage {
  getViewport(opts: { scale: number }): PdfjsViewport;
  streamTextContent(): PdfjsReadableStream;
}

interface PdfjsDocument {
  numPages: number;
  getPage(n: number): Promise<PdfjsPage>;
}

interface PdfjsModule {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(src: {
    data: ArrayBuffer;
    isEvalSupported?: boolean;
  }): { promise: Promise<PdfjsDocument> };
}

let pdfjsPromise: Promise<PdfjsModule> | null = null;
let workerSrcOverride: string | null = null;

/**
 * Override the pdfjs worker URL. Call this once before {@link extractText}.
 * Default: fetch `/pdf-worker-version.txt` (written by
 * `scripts/copy-pdf-worker.mjs`) and resolve to
 * `/pdf.worker.<version>.mjs`. Version-stamping the worker URL ensures
 * old service-worker caches can never serve a wrong-version worker
 * (which would otherwise trip pdfjs's strict 'API does not match
 * Worker version' check).
 */
export function setPdfWorkerSrc(src: string): void {
  workerSrcOverride = src;
}

async function defaultWorkerSrc(): Promise<string> {
  try {
    // `no-store` is a hint to the HTTP cache, not to the service worker:
    // sw.js matches the cache before hitting the network, so in an installed
    // PWA this is served from the cache regardless. That is fine — the cache
    // name carries the build version, so a deploy invalidates it — but do
    // not read this line as a freshness guarantee.
    const res = await fetch('/pdf-worker-version.txt', { cache: 'no-store' });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const version = (await res.text()).trim();
    if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`bad version '${version}'`);
    return `/pdf.worker.${version}.mjs`;
  } catch {
    // If the version file isn't reachable (very old shell, weird host),
    // fall back to the legacy path. May trigger a version mismatch on
    // first-load-after-major-bump but only on browsers stuck offline.
    return '/pdf.worker.min.mjs';
  }
}

async function loadPdfjs(): Promise<PdfjsModule> {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = pdfjsLib as unknown as PdfjsModule;
      pdfjs.GlobalWorkerOptions.workerSrc = workerSrcOverride ?? (await defaultWorkerSrc());
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

/**
 * Extract positioned text items from a PDF supplied as an ArrayBuffer.
 * Browser-only &mdash; pdfjs uses a Worker.
 */
export async function extractText(
  buffer: ArrayBuffer,
  fileName: string,
): Promise<PdfDocument> {
  const pdfjs = await loadPdfjs();
  // isEvalSupported:false stops pdfjs compiling font programs with
  // `new Function`, the vector for malicious-PDF code execution
  // (GHSA-wgrm-67xf-hhpq). Untrusted PDFs are this app's whole input.
  const doc = await pdfjs.getDocument({ data: buffer, isEvalSupported: false }).promise;
  const pages: PdfPage[] = [];
  const textParts: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    // Drive streamTextContent() manually instead of calling getTextContent(),
    // which internally uses `for await (const value of readableStream)`. That
    // relies on Symbol.asyncIterator on ReadableStream, which is missing in
    // older iOS WKWebViews and surfaces as
    // "undefined is not a function (near '...value of readableStream...')".
    const reader = page.streamTextContent().getReader();
    const rawItems: PdfjsTextItem[] = [];
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value?.items) rawItems.push(...value.items);
    }

    const items: PdfTextItem[] = rawItems.map((it) => {
      const [a, , , d, e, f] = it.transform;
      const fontSize = Math.hypot(a, d) || d;
      return {
        str: it.str,
        x: e,
        y: f,
        width: it.width,
        height: it.height,
        fontSize,
      };
    });

    pages.push({
      pageNumber: i,
      width: viewport.width,
      height: viewport.height,
      items,
    });

    textParts.push(items.map((it) => it.str).join(' '));
  }

  return {
    fileName,
    numPages: doc.numPages,
    pages,
    fullText: textParts.join('\n'),
  };
}

/**
 * Bucket text items into rows by their Y coordinate. Items whose Y is
 * within {@link tolerance} (in points) of the *running mean Y* of the
 * current row are considered part of that row; otherwise a new row is
 * opened. Within a row, items are sorted left-to-right by X. Rows are
 * returned top-to-bottom (largest Y first — PDF origin is bottom-left).
 *
 * The running-mean approach handles real-world PDFs where the first
 * item of a visual row can be a superscript or slightly mis-baselined
 * fragment. Anchoring to that first item's Y (the previous behaviour)
 * could split such rows in two.
 *
 * Used by table parsers to recover row structure from pdfjs's
 * stream-of-tokens output.
 */
export function bucketRows(items: PdfTextItem[], tolerance = 2): PdfTextItem[][] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: PdfTextItem[][] = [];
  const runningMean: number[] = [];
  for (const it of sorted) {
    const last = rows[rows.length - 1];
    const mean = runningMean[runningMean.length - 1];
    if (last && mean !== undefined && Math.abs(mean - it.y) <= tolerance) {
      last.push(it);
      runningMean[runningMean.length - 1] = (mean * (last.length - 1) + it.y) / last.length;
    } else {
      rows.push([it]);
      runningMean.push(it.y);
    }
  }
  for (const row of rows) row.sort((a, b) => a.x - b.x);
  return rows;
}
