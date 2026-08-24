/**
 * Edge-case round-trip for every CSV adapter using a shared fixture
 * set. Asserts that each row in the export is parseable as one record
 * (RFC 4180 quoting), never contains the literal word "undefined", and
 * preserves non-ASCII characters byte-for-byte.
 *
 * Adding a new CSV adapter? Add it to `csvAdapters` below and the
 * regression net is yours for free.
 */

import { describe, it, expect } from 'vitest';
import type { OutputAdapter } from './types';
import { csvLogten } from './csv-logten';
import { csvForeflight } from './csv-foreflight';
import { csvMccpilotlog } from './csv-mccpilotlog';
import { csvAafelog } from './csv-aafelog';
import { csvSafelog } from './csv-safelog';
import { csvGeneric } from './csv-generic';
import { edgeCaseLegs } from '../../../tests/fixtures/edge-case-legs';

const csvAdapters: OutputAdapter[] = [
  csvLogten,
  csvForeflight,
  csvMccpilotlog,
  csvAafelog,
  csvSafelog,
  csvGeneric,
];

async function blobToText(b: Blob): Promise<string> {
  return new Response(b).text();
}

/**
 * Minimal RFC 4180 record counter. Counts records (rows) in a CSV
 * string, respecting that quoted values may contain delimiters,
 * newlines, and escaped quotes. Used to assert each fixture produces
 * exactly one data row regardless of what characters it embeds.
 */
function countRecords(csv: string, delimiter = ','): number {
  let inQuote = false;
  let records = 0;
  let cellNonEmpty = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i]!;
    if (inQuote) {
      if (ch === '"') {
        if (csv[i + 1] === '"') {
          i++;
          cellNonEmpty = true;
        } else {
          inQuote = false;
        }
      } else {
        cellNonEmpty = true;
      }
      continue;
    }
    if (ch === '"') {
      inQuote = true;
      cellNonEmpty = true;
      continue;
    }
    if (ch === '\r') continue;
    if (ch === '\n') {
      if (cellNonEmpty) records++;
      cellNonEmpty = false;
      continue;
    }
    if (ch !== delimiter) cellNonEmpty = true;
  }
  if (cellNonEmpty) records++;
  return records;
}

describe.each(csvAdapters)('$id edge-case round-trip', (adapter) => {
  for (const { name, leg } of edgeCaseLegs) {
    it(`emits exactly one data record for "${name}"`, async () => {
      const csv = await blobToText(adapter.format([leg]));
      const records = countRecords(csv);
      // 1 header row + 1 data row.
      expect(records).toBe(2);
    });

    it(`never emits the literal "undefined" for "${name}"`, async () => {
      const csv = await blobToText(adapter.format([leg]));
      expect(csv).not.toMatch(/(^|[,;\t"])undefined($|[,;\t"\r\n])/);
    });

    it(`never emits a cell a spreadsheet would run as a formula ("${name}")`, async () => {
      const csv = await blobToText(adapter.format([leg]));
      // Walk every cell of every record. A cell may be quoted, so strip the
      // RFC 4180 quoting first — "=cmd" is still a formula once unquoted.
      for (const line of csv.replace(/^\uFEFF/, '').split('\r\n')) {
        if (!line) continue;
        for (const raw of line.split(/[,;\t]/)) {
          const cell = raw.startsWith('"') ? raw.slice(1).replace(/""/g, '"') : raw;
          expect(
            cell,
            `cell "${cell}" would evaluate as a formula in Excel / Sheets / Numbers`,
          ).not.toMatch(/^[=+\-@]/);
        }
      }
    });

    it(`preserves non-ASCII bytes when present ("${name}")`, async () => {
      if (!/[^\x00-\x7F]/.test(leg.pic ?? '')) return;
      const csv = await blobToText(adapter.format([leg]));
      // Decoder strips a leading BOM if present, so any non-ASCII chars
      // from the fixture must still appear verbatim in the output.
      for (const codepoint of leg.pic!) {
        if (codepoint.charCodeAt(0) > 127) {
          expect(csv).toContain(codepoint);
        }
      }
    });
  }
});
