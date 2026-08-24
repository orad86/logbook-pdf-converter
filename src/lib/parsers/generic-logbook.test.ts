import { describe, it, expect } from 'vitest';
import { genericLogbook } from './generic-logbook';
import { buildPdfDoc } from '../../../tests/fixtures/build-pdf-doc';
import {
  LAYOUT_A_HEADER_LINES,
  LAYOUT_A_FLIGHT_LINES,
  LAYOUT_A_SIM_LINES,
  LAYOUT_A_FOOTER_LINES,
  LAYOUT_B_HEADER_LINES,
  LAYOUT_B_FLIGHT_LINES,
  LAYOUT_B_FOOTER_LINES,
} from '../../../tests/fixtures/sample-rows';

function layoutA() {
  return buildPdfDoc([
    [...LAYOUT_A_HEADER_LINES, ...LAYOUT_A_FLIGHT_LINES, ...LAYOUT_A_SIM_LINES, ...LAYOUT_A_FOOTER_LINES],
  ]);
}
function layoutB() {
  return buildPdfDoc([[...LAYOUT_B_HEADER_LINES, ...LAYOUT_B_FLIGHT_LINES, ...LAYOUT_B_FOOTER_LINES]]);
}

describe('genericLogbook adapter', () => {
  describe('detect()', () => {
    it('scores high on layout A', () => {
      expect(genericLogbook.detect(layoutA())).toBeGreaterThan(0.7);
    });
    it('scores high on layout B', () => {
      expect(genericLogbook.detect(layoutB())).toBeGreaterThan(0.7);
    });
    it('returns 0 for unrelated text', () => {
      expect(genericLogbook.detect(buildPdfDoc([['Hello world. Some unrelated content.']]))).toBe(0);
    });
  });

  describe('parse() — layout A', () => {
    const result = genericLogbook.parse(layoutA());
    const flights = result.legs.filter((l) => !l.isSimulator);
    const sims = result.legs.filter((l) => l.isSimulator);

    it('extracts every flight row', () => {
      expect(flights).toHaveLength(LAYOUT_A_FLIGHT_LINES.length);
    });
    it('skips header and footer rows', () => {
      const hasHeaderLeak = result.legs.some((l) => l.from === 'GRAND' || l.from === 'subtotal' || l.from === 'PILOT');
      expect(hasHeaderLeak).toBe(false);
    });
    it('parses the first flight row exactly', () => {
      expect(flights[0]).toMatchObject({
        date: '2025-10-05',
        from: 'AAA',
        to: 'BBB',
        outUtc: '20:53',
        inUtc: '02:22',
        nextDayArrival: true,
        totalTime: '5:29',
        aircraftType: '74F',
        aircraftReg: 'XX-AAA',
        dayLandings: 1,
        nightLandings: 0,
        isSimulator: false,
      });
      expect(flights[0]?.pic).toContain('PILOTA');
    });
    it('detects same-day arrivals when no `+` is present', () => {
      const sameDay = flights.find((l) => l.date === '2025-10-06');
      expect(sameDay?.nextDayArrival).toBe(false);
    });

    it('does not flag next-day when `+` appears in remarks rather than after IN time (regression)', () => {
      // The Oct 6 fixture row contains '(FOS) + (CKR)MENASHE' in the
      // remarks. The '+' is crew-composition notation, not the next-day
      // marker. The parser must look only at the token immediately
      // after IN time.
      const sameDay = flights.find((l) => l.date === '2025-10-06');
      expect(sameDay?.nextDayArrival).toBe(false);
    });
    it('emits sim rows tagged isSimulator', () => {
      expect(sims).toHaveLength(LAYOUT_A_SIM_LINES.length);
      expect(sims[0]).toMatchObject({
        date: '2025-10-14',
        from: 'SIM',
        to: 'SIM',
        aircraftType: 'B744',
        totalTime: '4:00',
        isSimulator: true,
      });
    });

    it('leaves sim clock times empty rather than faking them', () => {
      // A sim session has a duration, not a departure and arrival time.
      // These previously held '00:00' and the duration, which meant every
      // exporter formatted a duration as a time of day.
      expect(sims[0]?.outUtc).toBe('');
      expect(sims[0]?.inUtc).toBe('');
      expect(sims[0]?.totalTime).toBe('4:00');
    });
  });

  describe('parse() — layout B', () => {
    const result = genericLogbook.parse(layoutB());

    it('extracts every flight row', () => {
      expect(result.legs).toHaveLength(LAYOUT_B_FLIGHT_LINES.length);
    });
    it('parses the first flight row exactly', () => {
      expect(result.legs[0]).toMatchObject({
        date: '2026-01-05',
        from: 'LLAA',
        to: 'LLBB',
        outUtc: '06:55',
        inUtc: '08:05',
        nextDayArrival: false,
        totalTime: '01:10',
        aircraftType: 'C650',
        aircraftReg: 'YY-AAA',
        pilotFunction: 'FO',
        pilotFlying: true,
        isSimulator: false,
      });
    });
    it('flags pilot flying via `<FO>` and not via plain `FO`', () => {
      const flying = result.legs.filter((l) => l.pilotFlying === true);
      const monitoring = result.legs.filter((l) => l.pilotFlying === undefined);
      expect(flying.length).toBeGreaterThan(0);
      expect(monitoring.length).toBeGreaterThan(0);
    });
    it('infers next-day arrival when ON < OFF', () => {
      const overnight = result.legs.find((l) => l.from === 'LLCC' && l.to === 'LLAA');
      expect(overnight?.nextDayArrival).toBe(true);
    });
    it('does not consume the from/to airports as PIC name (regression)', () => {
      // In layout B the registration appears *before* the airports.
      // A naive 'first uppercase token after reg' search would grab the
      // airports as PIC name pieces. The PIC must never equal an airport
      // pair from the same row.
      for (const leg of result.legs) {
        if (!leg.pic) continue;
        const pieces = leg.pic.split(/[,\s]+/).filter(Boolean);
        for (const piece of pieces) {
          expect(piece).not.toBe(leg.from);
          expect(piece).not.toBe(leg.to);
        }
      }
    });

    it('captures the COM/PIC name field (after the function tag)', () => {
      // The fixture rows place a mixed-case name token (Coma / Comb)
      // after <FO> / FO — mirroring real source data which prints PIC
      // names in mixed case ('Tzalah'-style), not all caps.
      const first = result.legs[0];
      expect(first?.pic).toBe('Coma');
    });

    it('captures mixed-case surnames (regression: Tzalah-style)', () => {
      // The relaxed name regex must accept names with leading capital
      // and trailing lowercase. Previously required all-caps and missed
      // every real-world non-airline source.
      const matches = result.legs.filter((l) => l.pic === 'Coma' || l.pic === 'Comb');
      expect(matches.length).toBe(result.legs.length);
    });

    it('does not promote distance / FDP integers to landings (regression)', () => {
      // The fixture rows include `212` (distance NM) AFTER the function
      // tag. The parser must stop the landings scan at the function tag
      // so these don't get picked up as a third / fourth landing count.
      for (const leg of result.legs) {
        if (leg.dayLandings !== undefined) expect(leg.dayLandings).toBeLessThan(20);
        if (leg.nightLandings !== undefined) expect(leg.nightLandings).toBeLessThan(20);
      }
    });

    it('skips the period-summary header and Powered-by footer', () => {
      const leak = result.legs.find(
        (l) => l.from === 'Position' || l.from === 'Powered' || l.from === 'Total',
      );
      expect(leak).toBeUndefined();
    });
  });

  describe('parse() — landings sanity', () => {
    it('caps absurd landing counts (distance leaking through as landings)', () => {
      // A row where a 3-digit distance somehow ends up where the parser
      // would otherwise read landings. The sanity cap (>20) drops it.
      const doc = buildPdfDoc([
        ['05-01-2026 C172 N1234-AB 10:00 KJFK KBOS 10:55 0:55 900 0 FO Pilot'],
      ]);
      const out = genericLogbook.parse(doc);
      const leg = out.legs[0];
      expect(leg).toBeDefined();
      expect(leg?.dayLandings).toBeUndefined(); // 900 dropped
    });
  });

  describe('parse() — warnings are meaningful', () => {
    // A warning only carries information if a correct parse is silent. Both
    // fixtures parse cleanly, so neither may report an aircraft-type
    // warning. Before the shape recogniser landed, layout A produced one
    // per row — a 15-leg report showed "15 warnings" against a completely
    // correct extraction, which taught the reader to ignore the count.
    it('layout A parses every aircraft type without warning', () => {
      const { legs, warnings } = genericLogbook.parse(layoutA());
      expect(legs.every((l) => l.aircraftType.length > 0)).toBe(true);
      expect(warnings.filter((w) => /aircraft type/i.test(w.message))).toEqual([]);
    });

    it('layout B parses every aircraft type without warning', () => {
      const { legs, warnings } = genericLogbook.parse(layoutB());
      expect(legs.every((l) => l.aircraftType.length > 0)).toBe(true);
      expect(warnings.filter((w) => /aircraft type/i.test(w.message))).toEqual([]);
    });
  });

  describe('parse() — robustness', () => {
    it('does not throw on rows with insufficient structure', () => {
      const doc = buildPdfDoc([['05-01-2026 some random words 06:55']]);
      const out = genericLogbook.parse(doc);
      expect(out.legs.filter((l) => !l.isSimulator)).toHaveLength(0);
    });
    it('handles ISO-formatted dates', () => {
      const doc = buildPdfDoc([['2026-01-05 C172 N12345-X 10:00 KJFK KBOS 10:55 0:55 0 0']]);
      const out = genericLogbook.parse(doc);
      expect(out.legs[0]?.date).toBe('2026-01-05');
    });
    it('handles US-style slash dates (DD/MM/YYYY interpreted)', () => {
      const doc = buildPdfDoc([['05/01/2026 C172 N1234-AB 10:00 KJFK KBOS 10:55 0:55 0 0']]);
      const out = genericLogbook.parse(doc);
      expect(out.legs[0]?.date).toBe('2026-01-05');
    });
  });
});
