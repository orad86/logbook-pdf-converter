/**
 * LogTen Pro CSV export profile.
 *
 * Schema verified to import correctly into LogTen Pro (and the
 * "Pilot logbook hours" / טעינת שעות לוגבוק loader, which is the same
 * column shape). LogTen Pro silently rejects rows when headers or
 * formats don't match what its importer expects &mdash; in particular,
 * decimal Total Time gets coerced to a 0.1-hour minimum increment. The
 * exact format below is what LogTen accepts:
 *
 *   DATE, Aircraft Type, Aircraft Id, #Flight, OUT, FROM, TO, In,
 *   Total Time, Day Ldg, PIC/P1 Crew, SIC/P2 Crew, SIC, PIC
 *
 * Fixed rules (the caller's `dateFormat` / `timeFormat` options are
 * intentionally ignored for this profile):
 *
 * - Date is `DD-MM-YYYY` with hyphens.
 * - Every time column &mdash; clock times (`OUT`, `In`) *and* durations
 *   (`Total Time`, `SIC`, `PIC`) &mdash; is `HH:mm`.
 * - `Total Time` always carries the block time. The role-split columns
 *   `SIC` and `PIC` repeat the block time in whichever column matches
 *   the leg's `pilotFunction`:
 *     - PIC                  &rarr; `PIC` column
 *     - SIC / FO / FOT / FOS / CRUISE &rarr; `SIC` column
 *     - OTHER                &rarr; neither
 * - `PIC/P1 Crew` is the captain's name (`leg.pic`).
 * - `SIC/P2 Crew` is the second-pilot's name (`leg.sic`). Empty when
 *   the parser didn't capture one &mdash; not every source records it.
 * - The aircraft-type column header is spelled "Aircraft Type".
 *
 *   HISTORY, because this is the one line here most likely to be "fixed"
 *   in the wrong direction: it previously read "Airfraft", and the comment
 *   claimed the typo was required verbatim for LogTen's loader to
 *   recognise the column. That was corrected deliberately (issue #98).
 *
 *   If LogTen ever starts dropping the aircraft type on import while the
 *   other columns land, this header is the first thing to suspect — the
 *   importer matches on header text and fails silently, so the symptom is
 *   missing data rather than an error. Reverting is a one-word change
 *   here plus the expected header in csv-logten.test.ts.
 * - Output is UTF-8 with BOM so loaders that don't sniff encoding read
 *   non-ASCII names correctly.
 */

import type { ColumnSpec } from './types';
import { makeCsvAdapter } from './csv-adapter';
import { formatLandings, formatTime } from './format';
import type { FlightLeg, PilotFunction } from '@/types/flight';

const SIC_LIKE: ReadonlySet<PilotFunction> = new Set(['SIC', 'FO', 'FOT', 'FOS', 'CRUISE']);

function formatDateDdMmYyyy(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}-${m}-${y}`;
}

function totalHhmm(leg: FlightLeg): string {
  return formatTime(leg.totalTime, 'hhmm');
}

function picTime(leg: FlightLeg): string {
  return leg.pilotFunction === 'PIC' ? totalHhmm(leg) : '';
}

function sicTime(leg: FlightLeg): string {
  return SIC_LIKE.has(leg.pilotFunction) ? totalHhmm(leg) : '';
}

const columns: ColumnSpec[] = [
  { id: 'date', header: 'DATE', project: (l) => formatDateDdMmYyyy(l.date) },
  { id: 'aircraftType', header: 'Aircraft Type', project: (l) => l.aircraftType },
  { id: 'aircraftReg', header: 'Aircraft Id', project: (l) => l.aircraftReg },
  { id: 'flightNumber', header: '#Flight', project: (l) => l.flightNumber ?? '' },
  { id: 'out', header: 'OUT', project: (l) => formatTime(l.outUtc, 'hhmm') },
  { id: 'from', header: 'FROM', project: (l) => l.from },
  { id: 'to', header: 'TO', project: (l) => l.to },
  { id: 'in', header: 'In', project: (l) => formatTime(l.inUtc, 'hhmm') },
  { id: 'totalTime', header: 'Total Time', project: (l) => totalHhmm(l) },
  { id: 'dayLandings', header: 'Day Ldg', project: (l) => formatLandings(l.dayLandings) },
  { id: 'picName', header: 'PIC/P1 Crew', project: (l) => l.pic ?? '' },
  { id: 'sicName', header: 'SIC/P2 Crew', project: (l) => l.sic ?? '' },
  { id: 'sicTime', header: 'SIC', project: (l) => sicTime(l) },
  { id: 'picTime', header: 'PIC', project: (l) => picTime(l) },
];

export const csvLogten = makeCsvAdapter({
  id: 'csv-logten',
  label: 'LogTen Pro (CSV)',
  columns,
  bom: true,
});
