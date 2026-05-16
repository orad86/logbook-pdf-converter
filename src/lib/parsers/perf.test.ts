/**
 * Parser performance smoke. Generates a synthetic logbook with many
 * leg rows and asserts the parser completes in well under a budget.
 *
 * This catches quadratic regressions early — most parser bugs that
 * tank performance show up in the row-bucketing or per-row classifier
 * loops, both of which we want to keep linear in token count.
 */

import { describe, it, expect } from 'vitest';
import { genericLogbook } from './generic-logbook';
import { buildPdfDoc } from '../../../tests/fixtures/build-pdf-doc';
import { LAYOUT_A_FLIGHT_LINES } from '../../../tests/fixtures/sample-rows';

const PERF_BUDGET_MS = 2000;
const TOTAL_LEGS = 1000; // ~10× a realistic month's flying.

describe('genericLogbook parser performance', () => {
  it(`parses ${TOTAL_LEGS} synthetic legs within ${PERF_BUDGET_MS} ms`, () => {
    // Spread the rows across many fake pages to mirror real PDFs and
    // exercise the per-page loop, not just one giant page.
    const linesPerPage = 50;
    const rowsPerPage: string[] = [];
    for (let i = 0; i < TOTAL_LEGS; i++) {
      rowsPerPage.push(LAYOUT_A_FLIGHT_LINES[i % LAYOUT_A_FLIGHT_LINES.length]!);
    }
    const pages: string[][] = [];
    for (let i = 0; i < rowsPerPage.length; i += linesPerPage) {
      pages.push(rowsPerPage.slice(i, i + linesPerPage));
    }

    const doc = buildPdfDoc(pages);
    const start = performance.now();
    const result = genericLogbook.parse(doc);
    const elapsed = performance.now() - start;

    // Generous floor — the parser is allowed to skip a handful of rows
    // if our synthetic input trips a heuristic; we mostly care that it
    // didn't crash or run away.
    expect(result.legs.length).toBeGreaterThanOrEqual(TOTAL_LEGS * 0.9);
    expect(elapsed, `parser took ${elapsed.toFixed(0)} ms`).toBeLessThan(PERF_BUDGET_MS);
  });
});
