import { describe, it, expect } from 'vitest';
import { classifyTokens } from './classify';
import {
  ensureIso,
  extractAircraftType,
  extractAirports,
  extractFunction,
  extractLandings,
  extractPic,
  extractSimRow,
  extractTimes,
  hasNextDayMarker,
  inferNextDayFromTimes,
  isSimulatorRow,
} from './extract';

const LAYOUT_A = '05OCT2025 TLV 20:53 LGG 02:22 + 74F XX-AAA 5:29 PILOTA, FIRSTA 1 0 0:00 5:29';
const LAYOUT_A_SAME_DAY = '06OCT2025 LGG 05:32 TLV 09:51 74F XX-AAA 4:19 PILOTB, FIRSTB 0 0';
const LAYOUT_B_FLY = '05-01-2026 C650 YY-AAA YYAAA 01-2026/3 06:55 LLAA LLBB 08:05 01:10 01:10 00:00 00:55 0 1 <FO> Coma 09:30 09:30 212 01:10';
const LAYOUT_B_MON = '05-01-2026 C650 YY-AAA YYAAA 01-2026/3 14:15 LLBB LLAA 15:30 01:15 01:15 00:00 01:05 0 1 FO Coma 09:30 09:30 212 01:15';
const SIM_ROW = '14/10/25 B744 4:00';

describe('ensureIso', () => {
  it('returns iso for a valid date', () => {
    expect(ensureIso({ iso: '2026-01-05', twoDigitYear: false })).toBe('2026-01-05');
  });
  it('returns undefined for a malformed iso', () => {
    expect(ensureIso({ iso: 'NaN-NaN-NaN', twoDigitYear: false })).toBeUndefined();
  });
  it('returns undefined for null', () => {
    expect(ensureIso(null)).toBeUndefined();
  });
});

describe('isSimulatorRow', () => {
  it('true for sim row (2-digit year, no airports, has time)', () => {
    expect(isSimulatorRow(classifyTokens(SIM_ROW))).toBe(true);
  });
  it('false for a real flight row', () => {
    expect(isSimulatorRow(classifyTokens(LAYOUT_A))).toBe(false);
  });
  it('false for the report header even though it has a date + time', () => {
    expect(isSimulatorRow(classifyTokens('Report Date 30APR2026 09:08'))).toBe(false);
  });
});

describe('extractSimRow', () => {
  it('returns duration + aircraft type for a sim row', () => {
    const r = extractSimRow(classifyTokens(SIM_ROW));
    expect(r).toEqual({ duration: '4:00', aircraftType: 'B744' });
  });
  it('returns undefined for non-sim row', () => {
    expect(extractSimRow(classifyTokens(LAYOUT_A))).toBeUndefined();
  });
});

describe('extractAirports', () => {
  it('returns from / to for a valid layout', () => {
    const r = extractAirports(classifyTokens(LAYOUT_A));
    expect(r?.from).toBe('TLV');
    expect(r?.to).toBe('LGG');
  });
  it('returns undefined when fewer than two airports', () => {
    expect(extractAirports(classifyTokens('05-01-2026 C650 06:55 4:19'))).toBeUndefined();
  });
});

describe('extractTimes', () => {
  it('OUT before TO airport, IN after TO airport', () => {
    const c = classifyTokens(LAYOUT_A);
    const a = extractAirports(c)!;
    const r = extractTimes(c, a.toIdx);
    expect(r?.out).toBe('20:53');
    expect(r?.in).toBe('02:22');
    expect(r?.block).toBe('5:29');
  });
  it('layout B has OUT before FROM (extractor still works since OUT < TO)', () => {
    const c = classifyTokens(LAYOUT_B_FLY);
    const a = extractAirports(c)!;
    const r = extractTimes(c, a.toIdx);
    expect(r?.out).toBe('06:55');
    expect(r?.in).toBe('08:05');
    expect(r?.block).toBe('01:10');
  });
});

describe('hasNextDayMarker / inferNextDayFromTimes', () => {
  it('explicit + after IN', () => {
    const c = classifyTokens(LAYOUT_A);
    const inIdx = extractTimes(c, extractAirports(c)!.toIdx)!.inIdx;
    expect(hasNextDayMarker(c, inIdx)).toBe(true);
  });
  it('no + on a same-day row', () => {
    const c = classifyTokens(LAYOUT_A_SAME_DAY);
    const inIdx = extractTimes(c, extractAirports(c)!.toIdx)!.inIdx;
    expect(hasNextDayMarker(c, inIdx)).toBe(false);
  });
  it('inferred true when IN < OUT', () => {
    expect(inferNextDayFromTimes('21:15', '01:05')).toBe(true);
  });
  it('inferred false when IN > OUT', () => {
    expect(inferNextDayFromTimes('06:55', '08:05')).toBe(false);
  });
});

describe('extractAircraftType', () => {
  /** Run the extractor over a raw row the way the parser does. */
  function typeOf(line: string) {
    const c = classifyTokens(line);
    const a = extractAirports(c)!;
    const t = extractTimes(c, a.toIdx)!;
    return extractAircraftType(c, a.fromIdx, t.outIdx, t.inIdx);
  }

  it('identifies a digit-led type (layout A) with no warning', () => {
    // Regression: this row used to reach the "token preceding registration"
    // fallback and warn, because the old primary path only scanned between
    // the date and the OUT time — a span that is empty in this layout. A
    // clean parse must not warn, or the warning count stops meaning anything.
    const r = typeOf(LAYOUT_A);
    expect(r.value).toBe('74F');
    expect(r.warning).toBeUndefined();
  });

  it('identifies a letter-led type (layout B) with no warning', () => {
    const r = typeOf(LAYOUT_B_FLY);
    expect(r.value).toBe('C650');
    expect(r.warning).toBeUndefined();
  });

  it('does not mistake ICAO airports or role tags for a type', () => {
    // Every non-type token here is all-letters or all-digits, so the
    // mixed letter-and-digit shape is what disambiguates.
    const r = typeOf('05NOV2025 EGLL 06:30 LFPG 07:45 B738 G-EUAA 1:15 HARRIS, DANIEL 1 0 0:00 1:15');
    expect(r.value).toBe('B738');
    expect(r.warning).toBeUndefined();
  });

  it('warns and prefers the token before the registration when ambiguous', () => {
    // A row carrying a second type-shaped token (here a short flight
    // number, A12) is genuinely ambiguous — so it warns, and says which
    // candidates it saw rather than silently picking one.
    const r = typeOf('05NOV2025 EGLL 06:30 LFPG 07:45 A12 B738 G-EUAA 1:15 HARRIS 1 0 0:00 1:15');
    expect(r.value).toBe('B738');
    expect(r.warning).toContain('A12');
    expect(r.warning).toContain('B738');
  });
});

describe('extractPic', () => {
  it('layout A: captures all-caps surname pieces', () => {
    const c = classifyTokens(LAYOUT_A);
    const a = extractAirports(c)!;
    const t = extractTimes(c, a.toIdx)!;
    expect(extractPic(c, a.fromIdx, a.toIdx, t.inIdx)).toContain('PILOTA');
  });
  it('layout B: captures mixed-case COM name (Tzalah-style)', () => {
    const c = classifyTokens(LAYOUT_B_FLY);
    const a = extractAirports(c)!;
    const t = extractTimes(c, a.toIdx)!;
    expect(extractPic(c, a.fromIdx, a.toIdx, t.inIdx)).toBe('Coma');
  });
  it('never returns the from/to airport as PIC (regression)', () => {
    const c = classifyTokens(LAYOUT_B_FLY);
    const a = extractAirports(c)!;
    const t = extractTimes(c, a.toIdx)!;
    const pic = extractPic(c, a.fromIdx, a.toIdx, t.inIdx);
    expect(pic).not.toBe('LLAA');
    expect(pic).not.toBe('LLBB');
  });
});

describe('extractLandings', () => {
  it('returns first two ints between IN time and the function tag', () => {
    expect(extractLandings(classifyTokens(LAYOUT_A))).toEqual({ day: 1, night: 0 });
    expect(extractLandings(classifyTokens(LAYOUT_B_FLY))).toEqual({ day: 0, night: 1 });
  });
  it('caps absurd values (regression: distance leak)', () => {
    const synth = classifyTokens('05-01-2026 C172 N1234-AB 10:00 KJFK KBOS 10:55 0:55 900 0 FO Pilot');
    const r = extractLandings(synth);
    expect(r.day).toBeUndefined(); // 900 dropped
  });
});

describe('extractFunction', () => {
  it('<FO> sets pilotFlying=true and fn=FO', () => {
    expect(extractFunction(classifyTokens(LAYOUT_B_FLY))).toEqual({ fn: 'FO', pilotFlying: true });
  });
  it('plain FO sets pilotFlying=undefined and fn=FO', () => {
    expect(extractFunction(classifyTokens(LAYOUT_B_MON))).toEqual({ fn: 'FO', pilotFlying: undefined });
  });
  it('no tag at all defaults to FO', () => {
    expect(extractFunction(classifyTokens(LAYOUT_A_SAME_DAY))).toEqual({ fn: 'FO', pilotFlying: undefined });
  });
});
