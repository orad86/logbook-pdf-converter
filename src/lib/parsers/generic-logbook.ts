/**
 * Source-agnostic logbook parser.
 *
 * Operator PDFs disagree on column order, header strings, date format,
 * and how they mark pilot-flying or next-day arrivals. They agree on a
 * structural fact: every flight leg has *one date*, *two airport codes*,
 * *two clock times* (out, in), and *at least one duration* (block /
 * total) on the same row.
 *
 * This parser exploits that. For each row, we classify tokens by shape
 * (date / time / airport / registration / pilot-flying tag / numeric /
 * word) and extract a {@link FlightLeg} from the positions of those
 * shape-matched tokens. No header strings, no operator branding, no
 * column numbers are encoded.
 *
 * Layout assumptions
 * ------------------
 * - Each leg occupies one visual row in the source PDF.
 * - The first date-shaped token on the row is the leg date.
 * - The first two airport-shaped tokens are FROM, then TO.
 * - The first time-shaped token before TO is the OUT time.
 * - The first time-shaped token after TO is the IN time.
 * - The first time-shaped token after IN that differs from IN is the
 *   block / total time.
 * - A literal `+` token after IN means next-day arrival.
 * - A token of shape `<X>` (with literal angle brackets, X is letters)
 *   means the licence holder was the pilot flying for the leg, and X is
 *   their function.
 * - A token of shape `<TYPE>-<ID>` is the aircraft registration.
 * - The first short alphanumeric token (length <= 5) sitting between
 *   the date area and the times that isn't a registration is the
 *   aircraft type code.
 *
 * Sim / synthetic-training rows
 * -----------------------------
 * If a row has a date shape but no airport pair, we treat it as a sim
 * session and emit a leg with `isSimulator: true`. Total time is the
 * first time-shaped token on the row.
 *
 * Tolerance
 * ---------
 * Rows that don't satisfy "1 date + 2 airports + 2 times + 1 duration"
 * (and aren't sim rows with a date + 1 duration) are skipped silently.
 * Rows that satisfy the structural minimum but produce a half-built
 * leg (e.g. unparseable date) push a warning and are skipped.
 */

import { bucketRows, type PdfDocument } from '@/lib/pdf/extract-text';
import type { FlightLeg, ParseWarning, PilotFunction } from '@/types/flight';
import type { InputAdapter } from './types';

const MONTHS: Record<string, string> = {
  JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
  JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12',
};

/* ---------- token shape recognisers ---------- */

const DATE_DDMMMYYYY = /^(\d{2})([A-Z]{3})(\d{4})$/;          // 05OCT2025
const DATE_DD_MM_YYYY = /^(\d{2})-(\d{2})-(\d{4})$/;          // 05-01-2026
const DATE_DD_SLASH_MM_YYYY = /^(\d{2})\/(\d{2})\/(\d{4})$/;  // 05/01/2026
const DATE_YYYY_MM_DD = /^(\d{4})-(\d{2})-(\d{2})$/;          // 2026-01-05
const DATE_DD_SLASH_MM_YY = /^(\d{2})\/(\d{2})\/(\d{2})$/;    // 14/10/25 (sim row)
const DATE_DD_MM_YY = /^(\d{2})-(\d{2})-(\d{2})$/;            // 14-10-25

const TIME_HHMM = /^\d{1,2}:\d{2}$/;                          // 06:55, 5:29
const AIRPORT = /^[A-Z]{3,4}$/;                               // TLV, LLBG (3 or 4 letters)
const REG = /^[A-Z0-9]{1,3}-[A-Z0-9]+$/;                      // 4X-ICA, N12345 not matched (no hyphen)
const PILOT_FLYING_TAG = /^<([A-Z]+)>$/;                      // <FO>, <PIC>
const PLAIN_FUNC_TAG = /^(PIC|SIC|FO|FOT|FOS|CRUISE|CA)$/;    // unbracketed
const INT_TOKEN = /^\d{1,4}$/;
const NEXT_DAY = '+';

interface ParsedDate {
  iso: string;
  /** True if the source format only encoded a 2-digit year. */
  twoDigitYear: boolean;
}

function parseDate(token: string): ParsedDate | null {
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

function isTime(t: string): boolean {
  return TIME_HHMM.test(t);
}

function inferNextDay(out: string, inn: string): boolean {
  const [oh, om] = out.split(':').map(Number);
  const [nh, nm] = inn.split(':').map(Number);
  if (oh === undefined || om === undefined || nh === undefined || nm === undefined) {
    return false;
  }
  return nh * 60 + nm < oh * 60 + om;
}

function mapFunction(tag: string): PilotFunction {
  switch (tag) {
    case 'PIC':
    case 'CA':
      return 'PIC';
    case 'SIC':
      return 'SIC';
    case 'FO':
      return 'FO';
    case 'FOT':
      return 'FOT';
    case 'FOS':
      return 'FOS';
    case 'CRUISE':
      return 'CRUISE';
    default:
      return 'OTHER';
  }
}

/* ---------- row tokenisation + extraction ---------- */

function tokenize(line: string): string[] {
  // Split on whitespace, then strip trailing commas inside surname tokens
  // (`PILOTA,` -> `PILOTA`). Preserve `<FO>` and `+` as their own tokens.
  return line.split(/\s+/).filter(Boolean).map((t) => t.replace(/,+$/, ''));
}

interface RowExtract {
  leg?: FlightLeg;
  warning?: string;
}

function extractRow(line: string, idx: number): RowExtract {
  const tokens = tokenize(line);
  if (tokens.length < 3) return {};

  // 1. Date is the first date-shaped token.
  let dateIdx = -1;
  let parsed: ParsedDate | null = null;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    const p = parseDate(t);
    if (p) {
      dateIdx = i;
      parsed = p;
      break;
    }
  }
  if (dateIdx < 0 || !parsed) return {};

  // 2. Airports: first 2 airport-shaped tokens after the date.
  const airportIdx: number[] = [];
  for (let i = dateIdx + 1; i < tokens.length; i++) {
    if (AIRPORT.test(tokens[i]!) && airportIdx.length < 2) airportIdx.push(i);
  }
  // 3. Times: every time-shaped token after the date, with positions.
  const timeIdx: number[] = [];
  for (let i = dateIdx + 1; i < tokens.length; i++) {
    if (isTime(tokens[i]!)) timeIdx.push(i);
  }

  // 4. Registration (first reg-shaped token).
  let regIdx = -1;
  for (let i = dateIdx + 1; i < tokens.length; i++) {
    if (REG.test(tokens[i]!)) {
      regIdx = i;
      break;
    }
  }

  // 5. Pilot-flying / function tag.
  let pfIdx = -1;
  let pfTag: string | undefined;
  let plainFuncIdx = -1;
  let plainFuncTag: string | undefined;
  for (let i = dateIdx + 1; i < tokens.length; i++) {
    const m = PILOT_FLYING_TAG.exec(tokens[i]!);
    if (m) {
      pfIdx = i;
      pfTag = m[1]!;
      break;
    }
    if (plainFuncIdx < 0 && PLAIN_FUNC_TAG.test(tokens[i]!)) {
      plainFuncIdx = i;
      plainFuncTag = tokens[i]!;
    }
  }

  /* --- sim-row branch ---
   * date with abbreviated (2-digit) year + 0 airport pair + a time →
   * synthetic training session. Operators reserve abbreviated dates for
   * the compact sim-training row format; metadata and report headers
   * always use full 4-digit-year dates, so this gate cleanly excludes
   * them without needing to recognise their text.
   */
  if (airportIdx.length < 2) {
    if (!parsed.twoDigitYear) return {};
    if (timeIdx.length === 0) return {};
    const totalTok = tokens[timeIdx[0]!]!;
    // Aircraft type is any short alphanumeric token between date and total
    // that isn't a registration.
    let acType = 'SIM';
    for (let i = dateIdx + 1; i < timeIdx[0]!; i++) {
      const t = tokens[i]!;
      if (t.length >= 2 && t.length <= 6 && /^[A-Z][A-Z0-9]+$/.test(t) && i !== regIdx) {
        acType = t;
        break;
      }
    }
    return {
      leg: {
        date: parsed.iso,
        from: 'SIM',
        to: 'SIM',
        outUtc: '00:00',
        inUtc: totalTok,
        nextDayArrival: false,
        totalTime: totalTok,
        aircraftType: acType,
        aircraftReg: 'SIM',
        pilotFunction: 'OTHER',
        isSimulator: true,
        remarks: `Simulator / synthetic training (${acType})`,
      },
    };
  }

  /* --- flight-row branch ---
   * Need at least 2 times.
   */
  if (timeIdx.length < 2) return {};

  const fromIdx = airportIdx[0]!;
  const toIdx = airportIdx[1]!;
  const from = tokens[fromIdx]!;
  const to = tokens[toIdx]!;

  // OUT = first time at index < toIdx.
  // IN  = first time at index > toIdx.
  let outTimeIdx = -1;
  let inTimeIdx = -1;
  for (const ti of timeIdx) {
    if (ti < toIdx && outTimeIdx < 0) outTimeIdx = ti;
    if (ti > toIdx && inTimeIdx < 0) {
      inTimeIdx = ti;
      break;
    }
  }
  if (outTimeIdx < 0 || inTimeIdx < 0) return {};
  const outTok = tokens[outTimeIdx]!;
  const inTok = tokens[inTimeIdx]!;

  // BLOCK = first time after IN that differs from IN, OR the second
  // time after IN if the first equals IN (some sources repeat).
  let blockTok: string | undefined;
  for (const ti of timeIdx) {
    if (ti <= inTimeIdx) continue;
    if (tokens[ti]! !== inTok) {
      blockTok = tokens[ti]!;
      break;
    }
  }
  // Fallback: if no time after IN, use the time *between* OUT and the
  // 'to' airport that came right before IN (block in some layouts is
  // colocated with arrival time).
  if (!blockTok) {
    // Use the difference IN-OUT (handles overnight) as a synthesized total.
    const [oh, om] = outTok.split(':').map(Number);
    const [nh, nm] = inTok.split(':').map(Number);
    if ([oh, om, nh, nm].every((n) => Number.isFinite(n))) {
      let mins = nh! * 60 + nm! - (oh! * 60 + om!);
      if (mins < 0) mins += 24 * 60;
      const hh = Math.floor(mins / 60);
      const mm = mins % 60;
      blockTok = `${hh}:${String(mm).padStart(2, '0')}`;
    } else {
      return {};
    }
  }

  // NEXT-DAY: literal '+' token *immediately* after IN, OR inferred
  // from IN < OUT. We can't accept '+' anywhere later in the row —
  // remarks frequently contain crew-composition notation like
  // '(FOS) + (CKR)MENASHE' which would otherwise produce a false +1
  // on a same-day flight.
  const explicitPlus = tokens[inTimeIdx + 1] === NEXT_DAY;
  const nextDayArrival = explicitPlus || inferNextDay(outTok, inTok);

  // Aircraft type: short alphanumeric token between date and OUT that
  // isn't a registration, isn't an airport, isn't a pilot-flying tag.
  let acTypeIdx = -1;
  for (let i = dateIdx + 1; i < outTimeIdx; i++) {
    const t = tokens[i]!;
    if (
      i !== regIdx &&
      i !== fromIdx &&
      t.length >= 2 &&
      t.length <= 6 &&
      /^[A-Z][A-Z0-9]+$/.test(t) &&
      !AIRPORT.test(t)
    ) {
      acTypeIdx = i;
      break;
    }
  }
  // Fallback: token immediately preceding the registration is often the type.
  if (acTypeIdx < 0 && regIdx > 0 && /^[A-Z0-9]+$/.test(tokens[regIdx - 1]!)) {
    acTypeIdx = regIdx - 1;
  }
  // Or the token immediately after the IN time (format A pattern).
  if (acTypeIdx < 0) {
    const candidate = tokens[inTimeIdx + 1];
    if (candidate && candidate !== NEXT_DAY && /^[A-Z][A-Z0-9]+$/.test(candidate)) {
      acTypeIdx = inTimeIdx + 1;
    }
  }
  const acType = acTypeIdx >= 0 ? tokens[acTypeIdx]! : '';
  const reg = regIdx >= 0 ? tokens[regIdx]! : '';

  // PIC name: tokens after both the registration AND the IN time, so we
  // never consume the from/to airport tokens as PIC name pieces in
  // layouts where the registration column comes before the airport
  // columns. We also skip airport indices, the function-tag positions,
  // and any token that is itself airport-shaped (3 or 4 caps).
  let pic: string | undefined;
  const skipIdx = new Set<number>([fromIdx, toIdx, regIdx, pfIdx, plainFuncIdx].filter((i) => i >= 0));
  const picStart = Math.max(regIdx + 1, inTimeIdx + 1);
  if (picStart < tokens.length) {
    const namePieces: string[] = [];
    for (let i = picStart; i < tokens.length; i++) {
      if (skipIdx.has(i)) continue;
      const t = tokens[i]!;
      // Surname-shaped: starts with an uppercase letter, then letters
      // (any case), hyphens, or apostrophes; length >= 2. Some sources
      // print names in all-caps ('MENASHE'), others in mixed case
      // ('Tzalah'); both must work. We don't filter on length to allow
      // short real surnames. picStart + skipIdx already prevent the
      // from/to airports from being mistaken for name pieces.
      const looksLikeName = /^[A-Z][A-Za-z'\-]{1,}$/.test(t);
      if (looksLikeName) {
        namePieces.push(t);
        if (namePieces.length >= 2) break;
      } else if (namePieces.length > 0) {
        break;
      }
    }
    if (namePieces.length > 0) pic = namePieces.join(', ');
  }

  // Landings: integer tokens between the IN time and the function tag.
  // The function tag (`<FO>` / plain `FO` / `PIC`) is the column that
  // always comes AFTER the takeoff/landing counts in the layouts we've
  // seen, but BEFORE 3-digit columns like Distance, FDP, B.H. that
  // would otherwise be picked up as landings (causing values like 900).
  const funcBoundaryIdx = [pfIdx, plainFuncIdx].filter((i) => i >= 0).sort((a, b) => a - b)[0];
  const landingsScanEnd = funcBoundaryIdx ?? tokens.length;
  const intIndices: number[] = [];
  for (let i = inTimeIdx + 1; i < landingsScanEnd; i++) {
    if (INT_TOKEN.test(tokens[i]!)) intIndices.push(i);
  }
  // Sanity cap: a single leg never has > 20 landings; if we somehow
  // captured a distance or FDP value, drop it.
  const SANE_LANDINGS = 20;
  function safeLandings(idx: number | undefined): number | undefined {
    if (idx === undefined) return undefined;
    const n = Number(tokens[idx]);
    return Number.isFinite(n) && n >= 0 && n <= SANE_LANDINGS ? n : undefined;
  }
  const dayLandings = safeLandings(intIndices[0]);
  const nightLandings = safeLandings(intIndices[1]);

  const pilotFunction = pfTag
    ? mapFunction(pfTag)
    : plainFuncTag
      ? mapFunction(plainFuncTag)
      : 'FO';

  if (!parsed.iso.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return { warning: `row ${idx}: malformed date ${tokens[dateIdx]}` };
  }

  return {
    leg: {
      date: parsed.iso,
      from,
      to,
      outUtc: outTok,
      inUtc: inTok,
      nextDayArrival,
      totalTime: blockTok,
      aircraftType: acType,
      aircraftReg: reg,
      pic,
      pilotFunction,
      pilotFlying: pfTag !== undefined ? true : undefined,
      dayLandings,
      nightLandings,
      isSimulator: false,
    },
  };
}

function rowsAsText(doc: PdfDocument): string[] {
  const lines: string[] = [];
  for (const page of doc.pages) {
    const rows = bucketRows(page.items);
    for (const row of rows) {
      const text = row.map((it) => it.str.trim()).filter(Boolean).join(' ');
      if (text) lines.push(text.replace(/\s+/g, ' ').trim());
    }
  }
  return lines;
}

export const genericLogbook: InputAdapter = {
  id: 'generic-logbook',
  label: 'Generic flight logbook (auto-detected layout)',

  detect(doc) {
    let hits = 0;
    for (const line of rowsAsText(doc)) {
      const r = extractRow(line, 0);
      if (r.leg) hits += 1;
      if (hits >= 3) return 1;
    }
    if (hits >= 1) return 0.7;
    return 0;
  },

  parse(doc) {
    const legs: FlightLeg[] = [];
    const warnings: ParseWarning[] = [];
    rowsAsText(doc).forEach((line, idx) => {
      const r = extractRow(line, idx);
      if (r.leg) legs.push(r.leg);
      else if (r.warning) warnings.push({ location: `row ${idx}`, message: r.warning });
    });
    return { legs, warnings };
  },
};
