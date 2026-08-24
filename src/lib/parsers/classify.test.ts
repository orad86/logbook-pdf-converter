import { describe, it, expect } from 'vitest';
import {
  classifyTokens,
  parseDate,
  tokenize,
  isTime,
  isAirport,
  isRegistration,
  isAircraftType,
  isInt,
  matchPilotFlyingTag,
  isPlainFuncTag,
} from './classify';

describe('tokenize', () => {
  it('splits on whitespace', () => {
    expect(tokenize('a b c')).toEqual(['a', 'b', 'c']);
  });
  it('strips trailing commas', () => {
    expect(tokenize('PILOTA, FIRSTA')).toEqual(['PILOTA', 'FIRSTA']);
  });
  it('handles empty input', () => {
    expect(tokenize('')).toEqual([]);
  });
});

describe('parseDate', () => {
  it.each([
    ['05OCT2025', '2025-10-05', false],
    ['05-01-2026', '2026-01-05', false],
    ['05/01/2026', '2026-01-05', false],
    ['2026-01-05', '2026-01-05', false],
    ['14/10/25', '2025-10-14', true],
    ['14-10-25', '2025-10-14', true],
    ['01/01/85', '1985-01-01', true], // 2-digit year >= 70 → 19xx
  ])('parses %s', (input, expected, _twoYear) => {
    const r = parseDate(input);
    expect(r?.iso).toBe(expected);
  });

  it('flags 2-digit-year format', () => {
    expect(parseDate('14/10/25')?.twoDigitYear).toBe(true);
    expect(parseDate('14-10-2025')?.twoDigitYear).toBe(false);
  });

  it('returns null on garbage', () => {
    expect(parseDate('hello')).toBeNull();
    expect(parseDate('99XYZ2025')).toBeNull(); // bad month abbrev
  });
});

describe('shape predicates', () => {
  it('isTime', () => {
    expect(isTime('06:55')).toBe(true);
    expect(isTime('5:29')).toBe(true);
    expect(isTime('5')).toBe(false);
    expect(isTime('5:29:00')).toBe(false);
  });
  it('isAirport', () => {
    expect(isAirport('TLV')).toBe(true);
    expect(isAirport('LLBG')).toBe(true);
    expect(isAirport('XX')).toBe(false);
    expect(isAirport('ABCDE')).toBe(false);
    expect(isAirport('Llbg')).toBe(false);
  });
  it('isRegistration', () => {
    expect(isRegistration('4X-ICA')).toBe(true);
    expect(isRegistration('XX-AAA')).toBe(true);
    expect(isRegistration('N1234-AB')).toBe(true);
    expect(isRegistration('N12345')).toBe(false); // no hyphen
  });
  it('isInt', () => {
    expect(isInt('1')).toBe(true);
    expect(isInt('1234')).toBe(true);
    expect(isInt('12345')).toBe(false);
    expect(isInt('1a')).toBe(false);
  });
  it('matchPilotFlyingTag', () => {
    expect(matchPilotFlyingTag('<FO>')?.[1]).toBe('FO');
    expect(matchPilotFlyingTag('<PIC>')?.[1]).toBe('PIC');
    expect(matchPilotFlyingTag('FO')).toBeNull();
  });
  it('isPlainFuncTag', () => {
    expect(isPlainFuncTag('FO')).toBe(true);
    expect(isPlainFuncTag('PIC')).toBe(true);
    expect(isPlainFuncTag('NOT')).toBe(false);
  });
});

describe('classifyTokens', () => {
  it('returns dateIdx -1 for a row with no date', () => {
    const c = classifyTokens('Powered by TCPDF');
    expect(c.dateIdx).toBe(-1);
    expect(c.airportIdx).toEqual([]);
  });

  it('classifies a layout-A row', () => {
    const c = classifyTokens('05OCT2025 TLV 20:53 LGG 02:22 + 74F XX-AAA 5:29 PILOTA, FIRSTA 1 0 0:00 5:29');
    expect(c.dateIdx).toBe(0);
    expect(c.date?.iso).toBe('2025-10-05');
    expect(c.date?.twoDigitYear).toBe(false);
    expect(c.airportIdx.map((i) => c.tokens[i])).toEqual(['TLV', 'LGG']);
    expect(c.regIdx).toBeGreaterThan(0);
    expect(c.tokens[c.regIdx]).toBe('XX-AAA');
    expect(c.timeIdx.length).toBeGreaterThanOrEqual(3);
  });

  it('classifies a layout-B row with `<FO>` tag', () => {
    const c = classifyTokens('05-01-2026 C650 YY-AAA YYAAA 01-2026/3 06:55 LLAA LLBB 08:05 01:10 01:10 00:00 00:55 0 1 <FO> Coma 09:30 09:30 212 01:10');
    expect(c.date?.iso).toBe('2026-01-05');
    expect(c.tokens[c.airportIdx[0]!]).toBe('LLAA');
    expect(c.tokens[c.airportIdx[1]!]).toBe('LLBB');
    expect(c.pfTag).toBe('FO');
    expect(c.pfIdx).toBeGreaterThan(0);
  });

  it('classifies plain `FO` tag without angle brackets', () => {
    const c = classifyTokens('05-01-2026 C650 YY-AAA YYAAA 01-2026/3 06:55 LLAA LLBB 08:05 01:10 01:10 00:00 00:55 0 1 FO Coma');
    expect(c.pfIdx).toBe(-1);
    expect(c.plainFuncIdx).toBeGreaterThan(0);
    expect(c.plainFuncTag).toBe('FO');
  });

  it('only collects integers between IN time and the function tag', () => {
    // Layout B: integers 0, 1 before <FO>; the 212 (distance) and 09:30
    // FDP times come AFTER and must not pollute landings.
    const c = classifyTokens('05-01-2026 C650 YY-AAA YYAAA 01-2026/3 06:55 LLAA LLBB 08:05 01:10 01:10 00:00 00:55 0 1 <FO> Coma 09:30 09:30 212 01:10');
    const ints = c.intIdxBeforeFunc.map((i) => c.tokens[i]);
    expect(ints).toEqual(['0', '1']);
  });

  it('recognises aircraft-type shapes without a fleet list', () => {
    // The shape is "2-4 uppercase alphanumerics with BOTH a letter and a
    // digit". That is what separates a type from the tokens it sits among.
    for (const t of ['74F', 'B744', 'C650', 'B738', 'A320', 'A20N', 'B77W', 'E190', 'DH8D', 'MD11', 'BCS3']) {
      expect(isAircraftType(t), `${t} should be a type`).toBe(true);
    }
    for (const t of [
      'EGLL', 'LLBB', 'AAA', // airports: all letters
      'PIC', 'FO', 'FOS', // role tags: all letters
      '0', '1', '212', '1151', // landings, distances: all digits
      'G-EUAA', 'XX-AAA', // registrations: hyphen
      '01-2026/3', // flight number: hyphen + slash
      '06:30', // time: colon
      'Coma', // name: mixed case
      'PILOTA', 'HARRIS', // names: too long, no digit
      '05NOV2025', // date: too long
    ]) {
      expect(isAircraftType(t), `${t} should NOT be a type`).toBe(false);
    }
  });

  it('collects every type-shaped token so ambiguity is visible', () => {
    // One candidate means identified; the extractor only warns when a row
    // offers more than one. See extractAircraftType.
    const one = classifyTokens('05OCT2025 AAA 20:53 BBB 02:22 + 74F XX-AAA 5:29 PILOTA, FIRSTA 1 0 0:00 5:29');
    expect(one.typeIdx.map((i) => one.tokens[i])).toEqual(['74F']);

    const two = classifyTokens('05OCT2025 AAA 20:53 BBB 02:22 A12 74F XX-AAA 5:29 PILOTA 1 0 0:00 5:29');
    expect(two.typeIdx.map((i) => two.tokens[i])).toEqual(['A12', '74F']);
  });

  it('flags 2-digit year as a sim-row marker', () => {
    const c = classifyTokens('14/10/25 B744 4:00');
    expect(c.date?.twoDigitYear).toBe(true);
    expect(c.airportIdx).toEqual([]);
    expect(c.timeIdx.length).toBe(1);
  });
});
