/**
 * Helper for parser tests: assemble a synthetic PdfDocument from an array
 * of row strings. Each row gets a distinct Y so `bucketRows` rebuilds them
 * faithfully. The parser sees exactly the same rowsAsText() output it
 * would see from a real PDF.
 */

import type { PdfDocument, PdfPage, PdfTextItem } from '@/lib/pdf/extract-text';

export function buildPdfDoc(rowTextByPage: string[][], fileName = 'fixture.pdf'): PdfDocument {
  const pages: PdfPage[] = rowTextByPage.map((rows, pageIdx) => {
    const items: PdfTextItem[] = rows.map((text, rowIdx) => ({
      str: text,
      x: 50,
      y: 1000 - rowIdx * 12, // top-to-bottom in PDF coords (large y = top)
      width: text.length * 5,
      height: 8,
      fontSize: 8,
    }));
    return {
      pageNumber: pageIdx + 1,
      width: 800,
      height: 1200,
      items,
    };
  });

  const fullText = pages.map((p) => p.items.map((i) => i.str).join('\n')).join('\n');

  return {
    fileName,
    numPages: pages.length,
    pages,
    fullText,
  };
}
