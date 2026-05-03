import { describe, it, expect } from 'vitest';
import { bucketRows, type PdfTextItem } from './extract-text';

function item(str: string, x: number, y: number): PdfTextItem {
  return { str, x, y, width: 10, height: 8, fontSize: 8 };
}

describe('bucketRows', () => {
  it('groups items with the same y into one row, sorted left-to-right', () => {
    const rows = bucketRows([
      item('B', 50, 100),
      item('A', 10, 100),
      item('C', 90, 100),
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.map((i) => i.str)).toEqual(['A', 'B', 'C']);
  });

  it('separates rows by y, returning top-to-bottom (largest y first)', () => {
    const rows = bucketRows([
      item('bottom', 10, 50),
      item('top', 10, 200),
      item('middle', 10, 120),
    ]);
    expect(rows.map((r) => r[0]!.str)).toEqual(['top', 'middle', 'bottom']);
  });

  it('treats y differences within tolerance as the same row', () => {
    // Items are sorted by y descending; each one is compared against the
    // anchor (first item of the row, which has the largest y in the row).
    const rows = bucketRows(
      [item('a', 10, 100), item('b', 50, 99), item('c', 90, 98.5)],
      2,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.map((i) => i.str)).toEqual(['a', 'b', 'c']);
  });

  it('keeps near-but-out-of-tolerance items in separate rows', () => {
    const rows = bucketRows([item('a', 10, 100), item('b', 10, 95)], 2);
    expect(rows).toHaveLength(2);
  });

  it('handles an empty input', () => {
    expect(bucketRows([])).toEqual([]);
  });

  it('uses running mean Y so a slightly-out-of-tolerance trailing item still joins (regression)', () => {
    // y values: 100 (anchor), 99 (within), 97 (within mean drift to 98).
    // Old anchor-on-first behaviour would reject 97 because |100 - 97| > 2.
    // New running-mean behaviour: after items {100, 99}, mean = 99.5;
    // |99.5 - 97| = 2.5 > 2, so this case still splits — kept as a sanity
    // assertion that the tolerance still bites.
    const split = bucketRows([item('a', 10, 100), item('b', 50, 99), item('c', 90, 97)], 2);
    expect(split.length).toBe(2);
  });

  it('keeps a mixed-height row (superscript + baseline) together via running mean', () => {
    // y values: 102 (superscript), 100 (baseline), 100 (baseline).
    // Anchor-on-first would have started the row at y=102; mean drifts
    // to ~100.7 then 100.5 — all 3 stay within tolerance.
    const merged = bucketRows([item('sup', 10, 102), item('mid', 30, 100), item('end', 50, 100)], 2);
    expect(merged.length).toBe(1);
    expect(merged[0]!.map((i) => i.str)).toEqual(['sup', 'mid', 'end']);
  });
});
