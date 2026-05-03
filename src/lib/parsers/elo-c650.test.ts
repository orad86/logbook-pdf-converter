import { describe, it, expect } from 'vitest';
import { eloC650 } from './elo-c650';
import { buildPdfDoc } from '../../../tests/fixtures/build-pdf-doc';
import {
  ELO_HEADER_LINES,
  ELO_FLIGHT_LINES,
  ELO_FOOTER_LINES,
} from '../../../tests/fixtures/elo-c650-rows';

function buildEloDoc() {
  return buildPdfDoc([[...ELO_HEADER_LINES, ...ELO_FLIGHT_LINES, ...ELO_FOOTER_LINES]]);
}

describe('eloC650 adapter', () => {
  it('detects an ELO PDF', () => {
    expect(eloC650.detect(buildEloDoc())).toBeGreaterThan(0.7);
  });

  it('returns 0 confidence for unrelated content', () => {
    const doc = buildPdfDoc([['random unrelated content']]);
    expect(eloC650.detect(doc)).toBe(0);
  });

  describe('parse()', () => {
    const result = eloC650.parse(buildEloDoc());

    it('extracts every flight row from the fixture', () => {
      expect(result.legs).toHaveLength(ELO_FLIGHT_LINES.length);
    });

    it('parses the first flight row correctly', () => {
      const first = result.legs[0];
      expect(first).toMatchObject({
        date: '2026-01-05',
        from: 'LLBG',
        to: 'HECA',
        outUtc: '06:55',
        inUtc: '08:05',
        nextDayArrival: false,
        totalTime: '01:10',
        ifr: '00:55',
        aircraftType: 'C650',
        aircraftReg: '4X-CZB',
        pilotFunction: 'FO',
        pilotFlying: true, // <FO> wrap
        dayLandings: 1,
        distanceNm: 212,
        isSimulator: false,
      });
    });

    it('flags pilot flying via the `<FO>` wrapper', () => {
      const flying = result.legs.filter((l) => l.pilotFlying);
      const notFlying = result.legs.filter((l) => l.pilotFlying === false);
      expect(flying.length).toBeGreaterThan(0);
      expect(notFlying.length).toBeGreaterThan(0);
    });

    it('infers next-day arrival when ON < OFF', () => {
      const overnight = result.legs.find((l) => l.from === 'OMDW' && l.to === 'LLBG');
      expect(overnight?.nextDayArrival).toBe(true);
    });

    it('omits night/IFR fields when source value is 00:00', () => {
      // None of the fixture rows have night time; all are 00:00 → undefined.
      expect(result.legs.every((l) => l.night === undefined)).toBe(true);
    });

    it('skips the period summary header and the Powered-by footer', () => {
      const leak = result.legs.find(
        (l) => l.from === 'Powered' || l.from === 'Position' || l.from === 'Total',
      );
      expect(leak).toBeUndefined();
    });

    it('does not throw on a row that looks like a flight but is malformed', () => {
      const doc = buildPdfDoc([
        ['05-01-2026 C650 4X-CZB BAD ROW WITHOUT TIMES'],
      ]);
      const out = eloC650.parse(doc);
      expect(out.legs).toHaveLength(0);
      expect(out.warnings.length).toBeGreaterThan(0);
    });
  });
});
