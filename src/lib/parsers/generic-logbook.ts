/**
 * Source-agnostic logbook parser.
 *
 * Operator PDFs disagree on column order, header strings, date format,
 * and how they mark pilot-flying or next-day arrivals. They agree on a
 * structural fact: every flight leg has *one date*, *two airport codes*,
 * *two clock times* (out, in), and *at least one duration* (block /
 * total) on the same row.
 *
 * This module is the orchestrator. The actual logic lives in two pure
 * sibling modules:
 *
 * - `classify.ts`  — token shape recognisers + indexed classification.
 * - `extract.ts`   — per-field extractors (one function per field).
 *
 * `parse()` here just walks the rows, classifies each, calls the field
 * extractors in order, and assembles a {@link FlightLeg}. No regexes,
 * no heuristics — those are kept in the modules above and tested
 * individually.
 */

import { bucketRows, type PdfDocument } from '@/lib/pdf/extract-text';
import type { FlightLeg, ParseWarning } from '@/types/flight';
import type { InputAdapter } from './types';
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

/** One extracted row, with the page it came from so warnings can say. */
interface SourceRow {
  text: string;
  /** 1-based page number. */
  page: number;
  /** 1-based row index within that page. */
  row: number;
}

/**
 * Row extraction is memoised per document.
 *
 * `detect()` and `parse()` are always called on the same document, one after
 * the other, and each used to run the full bucket-and-sort over every page.
 * `detect()` short-circuits after three matching rows, so the duplicate cost
 * was invisible on documents that parse — and paid in full on the ones that
 * do not, which are the slow ones already.
 *
 * A WeakMap keyed on the document means the entry is collected as soon as the
 * caller drops the document; nothing accumulates across conversions.
 */
const rowCache = new WeakMap<PdfDocument, SourceRow[]>();

function sourceRows(doc: PdfDocument): SourceRow[] {
  const cached = rowCache.get(doc);
  if (cached) return cached;

  const rows: SourceRow[] = [];
  for (const page of doc.pages) {
    let n = 0;
    for (const row of bucketRows(page.items)) {
      const text = row.map((it) => it.str.trim()).filter(Boolean).join(' ');
      if (!text) continue;
      n += 1;
      rows.push({ text: text.replace(/\s+/g, ' ').trim(), page: page.pageNumber, row: n });
    }
  }

  rowCache.set(doc, rows);
  return rows;
}

/** Plain row text, for the debug pane and the detect heuristic. */
function rowsAsText(doc: PdfDocument): string[] {
  return sourceRows(doc).map((r) => r.text);
}

function extractLeg(line: string, location: string, warnings: ParseWarning[]): FlightLeg | undefined {
  const c = classifyTokens(line);
  if (c.dateIdx < 0 || !c.date) return undefined;

  const isoDate = ensureIso(c.date);
  if (!isoDate) {
    warnings.push({ location, message: `bad date: ${c.tokens[c.dateIdx]}` });
    return undefined;
  }

  // Sim branch
  if (isSimulatorRow(c)) {
    const sim = extractSimRow(c);
    if (!sim) return undefined;
    return {
      date: isoDate,
      from: 'SIM',
      to: 'SIM',
      // A simulator session has a duration but no departure or arrival
      // clock time. These used to hold '00:00' and the duration, which put
      // a duration in a field the model documents as a time of day — every
      // exporter then formatted it as a clock time, and arrivalDate()
      // reasoned about it as one. Empty is the honest value; totalTime
      // already carries the duration.
      outUtc: '',
      inUtc: '',
      nextDayArrival: false,
      totalTime: sim.duration,
      aircraftType: sim.aircraftType,
      aircraftReg: 'SIM',
      pilotFunction: 'OTHER',
      isSimulator: true,
      remarks: `Simulator / synthetic training (${sim.aircraftType})`,
    };
  }

  // Flight branch
  const airports = extractAirports(c);
  if (!airports) return undefined;
  const { fromIdx, toIdx, from, to } = airports;

  const times = extractTimes(c, toIdx);
  if (!times) return undefined;
  const { outIdx, inIdx, out, in: inTok, block } = times;

  const nextDayArrival = hasNextDayMarker(c, inIdx) || inferNextDayFromTimes(out, inTok);

  const ac = extractAircraftType(c, fromIdx, outIdx, inIdx);
  if (ac.warning) warnings.push({ location, message: ac.warning });

  const reg = c.regIdx >= 0 ? c.tokens[c.regIdx]! : '';
  const pic = extractPic(c, fromIdx, toIdx, inIdx);
  const { day, night } = extractLandings(c);
  const { fn, pilotFlying } = extractFunction(c);

  return {
    date: isoDate,
    from,
    to,
    outUtc: out,
    inUtc: inTok,
    nextDayArrival,
    totalTime: block,
    aircraftType: ac.value ?? '',
    aircraftReg: reg,
    pic,
    pilotFunction: fn,
    pilotFlying,
    dayLandings: day,
    nightLandings: night,
    isSimulator: false,
  };
}

export const genericLogbook: InputAdapter = {
  id: 'generic-logbook',
  label: 'Generic flight logbook (auto-detected layout)',

  detect(doc) {
    let hits = 0;
    for (const { text } of sourceRows(doc)) {
      // Detection throws warnings away; it only counts structural matches.
      const leg = extractLeg(text, '', []);
      if (leg) hits += 1;
      if (hits >= 3) return 1;
    }
    if (hits >= 1) return 0.7;
    return 0;
  },

  parse(doc) {
    const legs: FlightLeg[] = [];
    const warnings: ParseWarning[] = [];
    for (const { text, page, row } of sourceRows(doc)) {
      // "page 3, row 12" rather than a document-wide row index: a bare
      // "row 214" on a twelve-page report is not something a user can act on.
      const leg = extractLeg(text, `page ${page}, row ${row}`, warnings);
      if (leg) legs.push(leg);
    }
    return { legs, warnings };
  },
};

/** Internal export for the debug pane (PR-D2) and integration tests. */
export const __internal = { rowsAsText, sourceRows, extractLeg, classifyTokens };
