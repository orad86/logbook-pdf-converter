import { describe, it, expect } from 'vitest';
import { detectFormat, DETECT_THRESHOLD } from './detect';
import { buildPdfDoc } from '../../../tests/fixtures/build-pdf-doc';
import {
  LAYOUT_A_HEADER_LINES,
  LAYOUT_A_FLIGHT_LINES,
  LAYOUT_B_HEADER_LINES,
  LAYOUT_B_FLIGHT_LINES,
} from '../../../tests/fixtures/sample-rows';

describe('detectFormat', () => {
  it('picks the generic adapter for layout A', () => {
    const doc = buildPdfDoc([[...LAYOUT_A_HEADER_LINES, ...LAYOUT_A_FLIGHT_LINES]]);
    const r = detectFormat(doc);
    expect(r.adapter?.id).toBe('generic-logbook');
    expect(r.confidence).toBeGreaterThan(DETECT_THRESHOLD);
  });

  it('picks the generic adapter for layout B', () => {
    const doc = buildPdfDoc([[...LAYOUT_B_HEADER_LINES, ...LAYOUT_B_FLIGHT_LINES]]);
    const r = detectFormat(doc);
    expect(r.adapter?.id).toBe('generic-logbook');
    expect(r.confidence).toBeGreaterThan(DETECT_THRESHOLD);
  });

  it('returns null when no adapter is confident', () => {
    const doc = buildPdfDoc([['unrelated content unrelated content']]);
    const r = detectFormat(doc);
    expect(r.adapter).toBeNull();
    expect(r.confidence).toBeLessThan(DETECT_THRESHOLD);
  });

  it('returns scores sorted high-to-low', () => {
    const doc = buildPdfDoc([[...LAYOUT_A_HEADER_LINES]]);
    const r = detectFormat(doc);
    for (let i = 1; i < r.scores.length; i++) {
      expect(r.scores[i - 1]!.score).toBeGreaterThanOrEqual(r.scores[i]!.score);
    }
  });
});
