/**
 * Token shape recognisers + classifier.
 *
 * Pure functions over tokenised row text. classifyTokens() is the
 * canonical first step of every flight-row extraction: it returns
 * indexed positions of every shape we care about, with no interpretation.
 * The per-field extractors in `extract.ts` consume the result.
 */

const DATE_DDMMMYYYY = /^(\d{2})([A-Z]{3})(\d{4})$/;
const DATE_DD_MM_YYYY = /^(\d{2})-(\d{2})-(\d{4})$/;
const DATE_DD_SLASH_MM_YYYY = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const DATE_YYYY_MM_DD = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_DD_SLASH_MM_YY = /^(\d{2})\/(\d{2})\/(\d{2})$/;
const DATE_DD_MM_YY = /^(\d{2})-(\d{2})-(\d{2})$/;

const TIME_HHMM = /^\d{1,2}:\d{2}$/;
const AIRPORT = /^[A-Z]{3,4}$/;
// Aircraft registration: prefix 1-5 alphanumerics, hyphen, suffix 2+
// alphanumerics. Captures civil regs like 4X-ICA, XX-AAA, N1234-AB,
// G-ABCD. Loose enough for the variety of national prefixes; tight
// enough to exclude flight numbers like '01-2026/3'.
const REG = /^[A-Z0-9]{1,5}-[A-Z0-9]{2,}$/;
const PILOT_FLYING_TAG = /^<([A-Z]+)>$/;
const PLAIN_FUNC_TAG = /^(PIC|SIC|FO|FOT|FOS|CRUISE|CA)$/;
const INT_TOKEN = /^\d{1,4}$/;
export const NEXT_DAY_MARKER = '+';

const MONTHS: Record<string, string> = {
  JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
  JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12',
};

export interface ParsedDate {
  iso: string;
  /** True when the source format encoded only a 2-digit year. */
  twoDigitYear: boolean;
}

export interface Classification {
  tokens: string[];
  /** Index of the first date-shaped token, or -1 if none. */
  dateIdx: number;
  /** Parsed date for tokens[dateIdx], or null. */
  date: ParsedDate | null;
  /** Indices of the first two airport-shaped tokens after the date. */
  airportIdx: number[];
  /** Indices of every time-shaped token after the date, in order. */
  timeIdx: number[];
  /** Index of the first registration-shaped token, or -1. */
  regIdx: number;
  /** Index of the angle-bracketed pilot-flying tag (e.g. <FO>), or -1. */
  pfIdx: number;
  /** Function tag captured from the angle brackets, e.g. 'FO'. */
  pfTag: string | null;
  /** Index of the first plain (unbracketed) function tag, or -1. */
  plainFuncIdx: number;
  /** Plain tag text, e.g. 'FO' / 'PIC'. */
  plainFuncTag: string | null;
  /** Indices of integer tokens after the IN time but before the
   *  function tag. Used by the landings extractor. */
  intIdxBeforeFunc: number[];
}

/** Split a row string into normalised tokens (whitespace-separated,
 *  trailing commas stripped from name fragments). */
export function tokenize(line: string): string[] {
  return line.split(/\s+/).filter(Boolean).map((t) => t.replace(/,+$/, ''));
}

/** Parse any of the supported date shapes; null on no match. */
export function parseDate(token: string): ParsedDate | null {
  let m = DATE_YYYY_MM_DD.exec(token);
  if (m) return { iso: `${m[1]}-${m[2]}-${m[3]}`, twoDigitYear: false };

  m = DATE_DD_MM_YYYY.exec(token);
  if (m) return { iso: `${m[3]}-${m[2]}-${m[1]}`, twoDigitYear: false };

  m = DATE_DD_SLASH_MM_YYYY.exec(token);
  if (m) return { iso: `${m[3]}-${m[2]}-${m[1]}`, twoDigitYear: false };

  m = DATE_DDMMMYYYY.exec(token);
  if (m) {
    const mon = MONTHS[m[2]!];
    if (!mon) return null;
    return { iso: `${m[3]}-${mon}-${m[1]}`, twoDigitYear: false };
  }

  m = DATE_DD_SLASH_MM_YY.exec(token) ?? DATE_DD_MM_YY.exec(token);
  if (m) {
    const yy = Number(m[3]);
    const yyyy = yy >= 70 ? `19${m[3]}` : `20${m[3]}`;
    return { iso: `${yyyy}-${m[2]}-${m[1]}`, twoDigitYear: true };
  }

  return null;
}

/** Shape tests, named so that callers read like spec text. */
export const isTime = (t: string): boolean => TIME_HHMM.test(t);
export const isAirport = (t: string): boolean => AIRPORT.test(t);
export const isRegistration = (t: string): boolean => REG.test(t);
export const isInt = (t: string): boolean => INT_TOKEN.test(t);
export const matchPilotFlyingTag = (t: string): RegExpExecArray | null => PILOT_FLYING_TAG.exec(t);
export const isPlainFuncTag = (t: string): boolean => PLAIN_FUNC_TAG.test(t);

/**
 * Classify every token in a row. The result is an indexed map; no token
 * is interpreted as a field yet — that's the extractor layer's job.
 */
export function classifyTokens(line: string): Classification {
  const tokens = tokenize(line);
  const c: Classification = {
    tokens,
    dateIdx: -1,
    date: null,
    airportIdx: [],
    timeIdx: [],
    regIdx: -1,
    pfIdx: -1,
    pfTag: null,
    plainFuncIdx: -1,
    plainFuncTag: null,
    intIdxBeforeFunc: [],
  };

  // First pass: date.
  for (let i = 0; i < tokens.length; i++) {
    const p = parseDate(tokens[i]!);
    if (p) {
      c.dateIdx = i;
      c.date = p;
      break;
    }
  }
  if (c.dateIdx < 0) return c;

  // Second pass over the post-date tokens for the rest.
  for (let i = c.dateIdx + 1; i < tokens.length; i++) {
    const t = tokens[i]!;

    if (isAirport(t) && c.airportIdx.length < 2) c.airportIdx.push(i);
    if (isTime(t)) c.timeIdx.push(i);
    if (isRegistration(t) && c.regIdx < 0) c.regIdx = i;

    const pfMatch = matchPilotFlyingTag(t);
    if (pfMatch && c.pfIdx < 0) {
      c.pfIdx = i;
      c.pfTag = pfMatch[1] ?? null;
    } else if (c.plainFuncIdx < 0 && isPlainFuncTag(t)) {
      c.plainFuncIdx = i;
      c.plainFuncTag = t;
    }
  }

  // Integers between IN time and the function tag (used by landings).
  // IN time = first time after the second airport.
  const toIdx = c.airportIdx[1];
  let inIdx = -1;
  if (toIdx !== undefined) {
    for (const ti of c.timeIdx) {
      if (ti > toIdx) {
        inIdx = ti;
        break;
      }
    }
  }
  const funcBoundaries = [c.pfIdx, c.plainFuncIdx].filter((i) => i >= 0);
  const intScanEnd = funcBoundaries.length ? Math.min(...funcBoundaries) : tokens.length;
  if (inIdx >= 0) {
    for (let i = inIdx + 1; i < intScanEnd; i++) {
      if (isInt(tokens[i]!)) c.intIdxBeforeFunc.push(i);
    }
  }

  return c;
}
