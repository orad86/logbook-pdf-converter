import { describe, it, expect } from 'vitest';
import { detectFormat, DETECT_THRESHOLD } from './detect';
import { buildPdfDoc } from '../../../tests/fixtures/build-pdf-doc';
import { CHALLENGE_HEADER_LINES, CHALLENGE_FLIGHT_LINES } from '../../../tests/fixtures/challenge-b744-rows';
import { ELO_HEADER_LINES, ELO_FLIGHT_LINES } from '../../../tests/fixtures/elo-c650-rows';

describe('detectFormat', () => {
  it('picks the Challenge adapter for a Challenge PDF', () => {
    const doc = buildPdfDoc([[...CHALLENGE_HEADER_LINES, ...CHALLENGE_FLIGHT_LINES]]);
    const r = detectFormat(doc);
    expect(r.adapter?.id).toBe('challenge-b744');
    expect(r.confidence).toBeGreaterThan(DETECT_THRESHOLD);
  });

  it('picks the ELO adapter for an ELO PDF', () => {
    const doc = buildPdfDoc([[...ELO_HEADER_LINES, ...ELO_FLIGHT_LINES]]);
    const r = detectFormat(doc);
    expect(r.adapter?.id).toBe('elo-c650');
    expect(r.confidence).toBeGreaterThan(DETECT_THRESHOLD);
  });

  it('returns null when no adapter is confident', () => {
    const doc = buildPdfDoc([['unrelated content unrelated content']]);
    const r = detectFormat(doc);
    expect(r.adapter).toBeNull();
    expect(r.confidence).toBeLessThan(DETECT_THRESHOLD);
    expect(r.scores).toHaveLength(2);
  });

  it('returns scores sorted high-to-low for UI display', () => {
    const doc = buildPdfDoc([[...CHALLENGE_HEADER_LINES]]);
    const r = detectFormat(doc);
    for (let i = 1; i < r.scores.length; i++) {
      expect(r.scores[i - 1]!.score).toBeGreaterThanOrEqual(r.scores[i]!.score);
    }
  });
});
