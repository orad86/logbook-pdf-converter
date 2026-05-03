import { describe, it, expect } from 'vitest';
import { challengeB744 } from './challenge-b744';
import { buildPdfDoc } from '../../../tests/fixtures/build-pdf-doc';
import {
  CHALLENGE_HEADER_LINES,
  CHALLENGE_FLIGHT_LINES,
  CHALLENGE_SIM_LINES,
  CHALLENGE_FOOTER_LINES,
} from '../../../tests/fixtures/challenge-b744-rows';

function buildChallengeDoc() {
  return buildPdfDoc([
    [
      ...CHALLENGE_HEADER_LINES,
      ...CHALLENGE_FLIGHT_LINES,
      ...CHALLENGE_SIM_LINES,
      ...CHALLENGE_FOOTER_LINES,
    ],
  ]);
}

describe('challengeB744 adapter', () => {
  describe('detect()', () => {
    it('scores high for a Challenge PDF', () => {
      const doc = buildChallengeDoc();
      expect(challengeB744.detect(doc)).toBeGreaterThan(0.7);
    });

    it('scores 0 for an unrelated document', () => {
      const doc = buildPdfDoc([['Hello world, this is something else.']]);
      expect(challengeB744.detect(doc)).toBe(0);
    });
  });

  describe('parse()', () => {
    const result = challengeB744.parse(buildChallengeDoc());

    it('extracts every flight row except the malformed last one', () => {
      // Last fixture row has no times &mdash; it must be skipped, not throw.
      const flightLegs = result.legs.filter((l) => !l.isSimulator);
      expect(flightLegs).toHaveLength(CHALLENGE_FLIGHT_LINES.length - 1);
    });

    it('skips the logo, header, and grand-total rows', () => {
      const headerLeak = result.legs.find(
        (l) => l.from === 'Challenge' || l.from === 'GRAND' || l.from === 'subtotal',
      );
      expect(headerLeak).toBeUndefined();
    });

    it('parses the first flight row exactly', () => {
      const first = result.legs.find((l) => !l.isSimulator);
      expect(first).toMatchObject({
        date: '2025-10-05',
        from: 'TLV',
        to: 'LGG',
        outUtc: '20:53',
        inUtc: '02:22',
        nextDayArrival: true,
        totalTime: '5:29',
        aircraftType: '74F',
        aircraftReg: '4X-ICA',
        dayLandings: 1,
        nightLandings: 0,
        isSimulator: false,
      });
      expect(first?.pic).toContain('PILOTA');
    });

    it('detects a same-day arrival (no `+` marker)', () => {
      const sameDay = result.legs.find((l) => l.date === '2025-10-06');
      expect(sameDay?.nextDayArrival).toBe(false);
    });

    it('captures the optional night/IFR columns when present', () => {
      const zrh = result.legs.find((l) => l.to === 'ZRH');
      expect(zrh?.night).toBe('1:48');
      expect(zrh?.ifr).toBe('1:48');
    });

    it('emits sim rows tagged isSimulator with a synthetic date', () => {
      const sims = result.legs.filter((l) => l.isSimulator);
      expect(sims).toHaveLength(CHALLENGE_SIM_LINES.length);
      expect(sims[0]).toMatchObject({
        date: '2025-10-14',
        from: 'SIM',
        to: 'SIM',
        aircraftType: 'B744',
        totalTime: '4:00',
      });
    });

    it('does not throw on malformed rows (warns instead)', () => {
      // Construct a row with a real Challenge layout but a bad date.
      const doc = buildPdfDoc([
        ['Challenge Group', '32XYZ2025 TLV 10:00 LGG 12:00 74F 4X-ICA 2:00 CREW 1 0'],
      ]);
      const out = challengeB744.parse(doc);
      // Either dropped entirely (regex miss) or warned (date validation).
      expect(out.legs.filter((l) => !l.isSimulator)).toHaveLength(0);
    });
  });
});
