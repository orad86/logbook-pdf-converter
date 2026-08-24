#!/usr/bin/env node
/**
 * Generate a sanitized sample logbook PDF for App Store screenshots.
 *
 * Emits a minimal text-only PDF in Layout A (airline multi-pilot table)
 * shape so the generic parser produces a nicely populated preview table.
 * No real names, registrations, or routes.
 *
 * Output: design/sample-logbook.pdf
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(__dirname, '..', 'design', 'sample-logbook.pdf');

const TITLE = 'PILOT LOGBOOK';
const META = 'Report Date 18MAY2026 09:08 Period 05NOV2025 - 20DEC2025';
const HEADER =
  'Date  Departure  Arrival  Aircraft  Multi-Pilot Time  Name PIC  Landings  Operational C.T.  Pilot Function Time  Synthetic Training';

// ICAO airport codes, ICAO aircraft type B738 (Boeing 737-800),
// UK-registered short-haul roster.
const ROWS = [
  '05NOV2025  EGLL 06:30  LFPG 07:45  B738  G-EUAA  1:15  HARRIS, DANIEL  1  0  0:00  1:15',
  '05NOV2025  LFPG 08:45  EGLL 10:00  B738  G-EUAA  1:15  HARRIS, DANIEL  1  0  0:00  1:15',
  '07NOV2025  EGLL 11:20  EHAM 12:30  B738  G-EUAA  1:10  HARRIS, DANIEL  1  0  0:00  1:10',
  '07NOV2025  EHAM 13:30  EGLL 14:40  B738  G-EUAA  1:10  HARRIS, DANIEL  1  0  0:00  1:10',
  '12NOV2025  EGLL 07:00  LEMD 09:25  B738  G-EUAB  2:25  HARRIS, DANIEL  1  0  0:00  2:25',
  '12NOV2025  LEMD 10:25  EGLL 12:50  B738  G-EUAB  2:25  HARRIS, DANIEL  1  0  0:00  2:25',
  '18NOV2025  EGLL 14:30  LIRF 17:10  B738  G-EUAC  2:40  HARRIS, DANIEL  1  0  0:00  2:40',
  '18NOV2025  LIRF 18:10  EGLL 20:55  B738  G-EUAC  2:45  HARRIS, DANIEL  1  0  0:30  2:45',
  '25NOV2025  EGLL 06:00  LEBL 08:10  B738  G-EUAA  2:10  HARRIS, DANIEL  1  0  0:00  2:10',
  '25NOV2025  LEBL 09:10  EGLL 11:20  B738  G-EUAA  2:10  HARRIS, DANIEL  1  0  0:00  2:10',
  '01DEC2025  EGLL 19:15  EIDW 20:40  B738  G-EUAB  1:25  HARRIS, DANIEL  1  0  0:45  1:25',
  '01DEC2025  EIDW 21:30  EGLL 22:55  B738  G-EUAB  1:25  HARRIS, DANIEL  1  0  1:25  1:25',
  '10DEC2025  EGLL 21:30  LGAV 03:15 +  B738  G-EUAC  3:45  HARRIS, DANIEL  1  0  3:45  3:45',
  '11DEC2025  LGAV 05:00  EGLL 07:45  B738  G-EUAC  3:45  HARRIS, DANIEL  1  0  2:15  3:45',
  '20DEC2025  EGLL 09:00  LPPT 11:45  B738  G-EUAA  2:45  HARRIS, DANIEL  1  0  0:00  2:45',
];

const FOOTER1 = 'subtotal / 738  32:30';
const FOOTER2 = 'GRAND TOTAL  15  0  8:40  32:30';

// --- Minimal PDF emitter -------------------------------------------------
// Single page, Helvetica, one text line per row. Coordinates in points
// (1/72 in). Origin bottom-left.

const PAGE_W = 792; // US Letter landscape
const PAGE_H = 612;
const MARGIN_L = 36;
const TOP_Y = 560;
const LINE_GAP = 16;
const FONT_SIZE = 9;
const TITLE_SIZE = 14;
const HEADER_SIZE = 8;

function escapePdfString(s) {
  return s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function buildContentStream() {
  const lines = [];
  let y = TOP_Y;

  lines.push('BT');
  lines.push(`/F2 ${TITLE_SIZE} Tf`);
  lines.push(`${MARGIN_L} ${y} Td`);
  lines.push(`(${escapePdfString(TITLE)}) Tj`);
  lines.push('ET');

  y -= 22;
  lines.push('BT');
  lines.push(`/F1 ${HEADER_SIZE} Tf`);
  lines.push(`${MARGIN_L} ${y} Td`);
  lines.push(`(${escapePdfString(META)}) Tj`);
  lines.push('ET');

  y -= 20;
  lines.push('BT');
  lines.push(`/F2 ${HEADER_SIZE} Tf`);
  lines.push(`${MARGIN_L} ${y} Td`);
  lines.push(`(${escapePdfString(HEADER)}) Tj`);
  lines.push('ET');

  y -= LINE_GAP;
  for (const row of ROWS) {
    lines.push('BT');
    lines.push(`/F1 ${FONT_SIZE} Tf`);
    lines.push(`${MARGIN_L} ${y} Td`);
    lines.push(`(${escapePdfString(row)}) Tj`);
    lines.push('ET');
    y -= LINE_GAP;
  }

  y -= 8;
  lines.push('BT');
  lines.push(`/F2 ${FONT_SIZE} Tf`);
  lines.push(`${MARGIN_L} ${y} Td`);
  lines.push(`(${escapePdfString(FOOTER1)}) Tj`);
  lines.push('ET');

  y -= LINE_GAP;
  lines.push('BT');
  lines.push(`/F2 ${FONT_SIZE} Tf`);
  lines.push(`${MARGIN_L} ${y} Td`);
  lines.push(`(${escapePdfString(FOOTER2)}) Tj`);
  lines.push('ET');

  return lines.join('\n');
}

function buildPdf() {
  const content = buildContentStream();
  const objects = [];

  // 1: Catalog, 2: Pages, 3: Page, 4: Font Helvetica, 5: Font Helvetica-Bold, 6: Contents
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  objects.push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
  );
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
  objects.push(`<< /Length ${Buffer.byteLength(content, 'binary')} >>\nstream\n${content}\nendstream`);

  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  let body = '';
  const offsets = [];
  let pos = Buffer.byteLength(header, 'binary');

  objects.forEach((obj, i) => {
    offsets.push(pos);
    const entry = `${i + 1} 0 obj\n${obj}\nendobj\n`;
    body += entry;
    pos += Buffer.byteLength(entry, 'binary');
  });

  const xrefOffset = pos;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }

  const trailer =
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(header + body + xref + trailer, 'binary');
}

mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, buildPdf());
console.log(`Wrote ${OUT_PATH}`);
