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

function extractLeg(line: string, idx: number, warnings: ParseWarning[]): FlightLeg | undefined {
  const c = classifyTokens(line);
  if (c.dateIdx < 0 || !c.date) return undefined;

  const isoDate = ensureIso(c.date);
  if (!isoDate) {
    warnings.push({ location: `row ${idx}`, message: `bad date: ${c.tokens[c.dateIdx]}` });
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
      outUtc: '00:00',
      inUtc: sim.duration,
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
  if (ac.warning) warnings.push({ location: `row ${idx}`, message: ac.warning });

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
    for (const line of rowsAsText(doc)) {
      const leg = extractLeg(line, 0, []);
      if (leg) hits += 1;
      if (hits >= 3) return 1;
    }
    if (hits >= 1) return 0.7;
    return 0;
  },

  parse(doc) {
    const legs: FlightLeg[] = [];
    const warnings: ParseWarning[] = [];
    rowsAsText(doc).forEach((line, idx) => {
      const leg = extractLeg(line, idx, warnings);
      if (leg) legs.push(leg);
    });
    return { legs, warnings };
  },
};

/** Internal export for the debug pane (PR-D2) and integration tests. */
export const __internal = { rowsAsText, extractLeg, classifyTokens };
