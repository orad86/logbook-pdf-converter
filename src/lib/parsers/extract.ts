/**
 * Per-field extractors. Pure functions over a {@link Classification}.
 *
 * Each extractor handles one field. They are deliberately small (≤30
 * lines) and individually testable. The orchestrator in
 * `generic-logbook.ts` composes them.
 */

import type { Classification, ParsedDate } from './classify';
import { NEXT_DAY_MARKER } from './classify';
import { mapRoleTag } from './role-tags';

export interface ExtractResult<T> {
  value: T | undefined;
  /** Optional warning to surface up to the caller. */
  warning?: string;
}

/** True iff the leg is a sim row (date + duration, no airport pair).
 *  Gated on the abbreviated 2-digit year that operators reserve for
 *  these compact entries. */
export function isSimulatorRow(c: Classification): boolean {
  if (!c.date?.twoDigitYear) return false;
  if (c.airportIdx.length >= 2) return false;
  return c.timeIdx.length > 0;
}

/** Sim rows synthesise a sim-FlightLeg. Returns the duration token and
 *  an aircraft-type guess (the first short alphanumeric token between
 *  date and duration that isn't a registration). */
export function extractSimRow(c: Classification): { duration: string; aircraftType: string } | undefined {
  if (!isSimulatorRow(c)) return undefined;
  const durationIdx = c.timeIdx[0];
  if (durationIdx === undefined) return undefined;
  const duration = c.tokens[durationIdx]!;

  let acType = 'SIM';
  for (let i = c.dateIdx + 1; i < durationIdx; i++) {
    const t = c.tokens[i]!;
    if (i !== c.regIdx && t.length >= 2 && t.length <= 6 && /^[A-Z][A-Z0-9]+$/.test(t)) {
      acType = t;
      break;
    }
  }
  return { duration, aircraftType: acType };
}

/** Pull from / to airport codes (always populated for flight rows). */
export function extractAirports(c: Classification): { fromIdx: number; toIdx: number; from: string; to: string } | undefined {
  const [fromIdx, toIdx] = c.airportIdx;
  if (fromIdx === undefined || toIdx === undefined) return undefined;
  return { fromIdx, toIdx, from: c.tokens[fromIdx]!, to: c.tokens[toIdx]! };
}

/**
 * OUT/IN/block times.
 *
 * - OUT = first time at index < toIdx.
 * - IN  = first time at index > toIdx.
 * - block = first time after IN that differs from IN (some sources
 *   repeat IN as a separate column); falls back to a synthesised
 *   IN-OUT difference (handles overnight rolls).
 */
export function extractTimes(
  c: Classification,
  toIdx: number,
): { outIdx: number; inIdx: number; out: string; in: string; block: string } | undefined {
  let outIdx = -1;
  let inIdx = -1;
  for (const ti of c.timeIdx) {
    if (ti < toIdx && outIdx < 0) outIdx = ti;
    if (ti > toIdx && inIdx < 0) {
      inIdx = ti;
      break;
    }
  }
  if (outIdx < 0 || inIdx < 0) return undefined;
  const out = c.tokens[outIdx]!;
  const inn = c.tokens[inIdx]!;

  let block: string | undefined;
  for (const ti of c.timeIdx) {
    if (ti <= inIdx) continue;
    if (c.tokens[ti]! !== inn) {
      block = c.tokens[ti]!;
      break;
    }
  }
  if (!block) {
    const [oh, om] = out.split(':').map(Number);
    const [nh, nm] = inn.split(':').map(Number);
    if ([oh, om, nh, nm].every((n) => Number.isFinite(n))) {
      let mins = nh! * 60 + nm! - (oh! * 60 + om!);
      if (mins < 0) mins += 24 * 60;
      const hh = Math.floor(mins / 60);
      const mm = mins % 60;
      block = `${hh}:${String(mm).padStart(2, '0')}`;
    } else {
      return undefined;
    }
  }
  return { outIdx, inIdx, out, in: inn, block };
}

/** True iff the row carries a literal `+` token immediately after IN.
 *  Anywhere else (e.g. in remarks crew-composition notation) doesn't
 *  count — see PR #32 / review of regression. */
export function hasNextDayMarker(c: Classification, inIdx: number): boolean {
  return c.tokens[inIdx + 1] === NEXT_DAY_MARKER;
}

export function inferNextDayFromTimes(out: string, inn: string): boolean {
  const [oh, om] = out.split(':').map(Number);
  const [nh, nm] = inn.split(':').map(Number);
  if (oh === undefined || om === undefined || nh === undefined || nm === undefined) return false;
  return nh * 60 + nm < oh * 60 + om;
}

/**
 * Aircraft type.
 *
 * Identified by token shape, not by column position — see `isAircraftType`
 * in classify.ts for the shape and why it is decidable. When the row holds
 * exactly one type-shaped token, that token IS the type and no warning is
 * raised; there is nothing being guessed.
 *
 * This used to work the other way round: the primary path scanned the span
 * between the date and the OUT time, which is empty in the common airline
 * layout (`date FROM out TO in TYPE REG ...`), so every row fell through to
 * "token preceding the registration" and warned. A correct parse of a
 * 15-leg report produced 15 warnings, which trained the reader to ignore
 * them — the opposite of what a warning is for.
 *
 * The positional fallbacks are kept for rows where the shape genuinely does
 * not resolve, and those still warn, because there they really are guesses.
 */
export function extractAircraftType(c: Classification, fromIdx: number, outIdx: number, inIdx: number): ExtractResult<string> {
  // Primary: the row's own type-shaped tokens.
  const candidates = c.typeIdx.filter((i) => i !== c.regIdx && i !== fromIdx);

  if (candidates.length === 1) {
    return { value: c.tokens[candidates[0]!]! };
  }

  if (candidates.length > 1) {
    // Genuinely ambiguous. Prefer the one immediately before the
    // registration — type and tail number are printed as a pair in every
    // layout seen so far — and say that a choice was made.
    const beforeReg = candidates.find((i) => i === c.regIdx - 1);
    const chosen = beforeReg ?? candidates[0]!;
    return {
      value: c.tokens[chosen]!,
      warning:
        `row has ${candidates.length} aircraft-type-shaped tokens ` +
        `(${candidates.map((i) => c.tokens[i]!).join(', ')}); used ${c.tokens[chosen]!}`,
    };
  }

  // Fallback 1: token immediately preceding the registration.
  if (c.regIdx > 0 && /^[A-Z0-9]+$/.test(c.tokens[c.regIdx - 1]!)) {
    return {
      value: c.tokens[c.regIdx - 1]!,
      warning: `aircraft type guessed from token preceding registration`,
    };
  }
  // Fallback 2: token immediately after IN time.
  const candidate = c.tokens[inIdx + 1];
  if (candidate && candidate !== NEXT_DAY_MARKER && /^[A-Z][A-Z0-9]+$/.test(candidate)) {
    return {
      value: candidate,
      warning: `aircraft type guessed from token after IN time`,
    };
  }
  return { value: undefined, warning: `aircraft type not found on row` };
}

/**
 * PIC name: surname-shaped tokens AFTER both regIdx and inIdx, skipping
 * known structural positions (airports, registration, function tags).
 * Accepts mixed case (Tzalah-style) as well as all-caps (MENASHE-style).
 */
export function extractPic(c: Classification, fromIdx: number, toIdx: number, inIdx: number): string | undefined {
  const skipIdx = new Set<number>(
    [fromIdx, toIdx, c.regIdx, c.pfIdx, c.plainFuncIdx].filter((i) => i >= 0),
  );
  const start = Math.max(c.regIdx + 1, inIdx + 1);
  if (start >= c.tokens.length) return undefined;

  const pieces: string[] = [];
  for (let i = start; i < c.tokens.length; i++) {
    if (skipIdx.has(i)) continue;
    const t = c.tokens[i]!;
    const looksLikeName = /^[A-Z][A-Za-z'\-]{1,}$/.test(t);
    if (looksLikeName) {
      pieces.push(t);
      if (pieces.length >= 2) break;
    } else if (pieces.length > 0) {
      break;
    }
  }
  return pieces.length ? pieces.join(', ') : undefined;
}

/** Day / night landings, capped at 20 to drop polluting integers
 *  (distance NM, FDP minutes) that leak into the integer stream when
 *  the row layout has them between IN time and the function tag. */
const SANE_LANDINGS = 20;
function safeLandings(idx: number | undefined, tokens: string[]): number | undefined {
  if (idx === undefined) return undefined;
  const n = Number(tokens[idx]);
  return Number.isFinite(n) && n >= 0 && n <= SANE_LANDINGS ? n : undefined;
}
export function extractLandings(c: Classification): { day: number | undefined; night: number | undefined } {
  return {
    day: safeLandings(c.intIdxBeforeFunc[0], c.tokens),
    night: safeLandings(c.intIdxBeforeFunc[1], c.tokens),
  };
}

/** Pilot function from a tag (angle-bracketed first; plain second;
 *  default 'FO'). Returns also whether the leg holder was pilot
 *  flying (only true when the angle-bracketed tag was present). */
export function extractFunction(c: Classification): { fn: ReturnType<typeof mapRoleTag>; pilotFlying: boolean | undefined } {
  const tag = c.pfTag ?? c.plainFuncTag;
  return {
    fn: tag ? mapRoleTag(tag) : 'FO',
    pilotFlying: c.pfTag !== null ? true : undefined,
  };
}

export function ensureIso(d: ParsedDate | null): string | undefined {
  if (!d) return undefined;
  return /^\d{4}-\d{2}-\d{2}$/.test(d.iso) ? d.iso : undefined;
}
