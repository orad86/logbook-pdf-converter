/**
 * Shared formatters used by every CSV ColumnSpec and by the JSON adapter
 * for date/time normalization.
 */

import type { DateFormat, TimeFormat } from './types';

/**
 * `date` is always 'YYYY-MM-DD' in the canonical model.
 */
export function formatDate(date: string, fmt: DateFormat): string {
  if (fmt === 'iso') return date;
  const [y, m, d] = date.split('-');
  if (!y || !m || !d) return date;
  if (fmt === 'us') return `${m}/${d}/${y}`;
  return `${d}/${m}/${y}`; // eu
}

/**
 * `time` is always 'HH:mm' in the canonical model. Decimal output is
 * hours with two decimals (LogTen, ForeFlight, and most spreadsheets
 * expect this when you ask for decimal hours).
 */
export function formatTime(time: string | undefined, fmt: TimeFormat): string {
  if (!time) return '';
  if (fmt === 'hhmm') return time;
  const [hh, mm] = time.split(':').map(Number);
  if (hh === undefined || mm === undefined || Number.isNaN(hh) || Number.isNaN(mm)) return '';
  return (hh + mm / 60).toFixed(2);
}

/**
 * Landing-count projector. Returns empty string when the source PDF
 * had no value (undefined) — distinct from `0` which means 'asserted
 * zero landings'. Some logbook apps treat empty and 0 differently
 * (empty = 'use my default', 0 = 'no landings on this leg'); the
 * named profiles all share this projector via formatLandings.
 */
export function formatLandings(n: number | undefined): string {
  return n === undefined ? '' : String(n);
}

/** Distance NM projector with the same empty-vs-zero semantics. */
export function formatDistance(n: number | undefined): string {
  return n === undefined || n === 0 ? '' : String(n);
}

/**
 * Characters that make a spreadsheet treat a cell as a formula rather than
 * as text. Excel, Sheets and Numbers all do this, and `=HYPERLINK(...)` /
 * `=WEBSERVICE(...)` will happily make a network request on open.
 *
 * RFC 4180 says nothing about this — it governs how a cell is *parsed*, not
 * what an application does with the parsed text — so quoting alone is not a
 * defence. A quoted `"=cmd|'/c calc'!A0"` is still a formula once unquoted.
 */
const FORMULA_LEAD = /^[=+\-@\t\r]/;

/**
 * Neutralise a cell that would otherwise be read as a formula, by prefixing
 * a single quote — the convention every major spreadsheet understands as
 * "treat the rest as literal text".
 *
 * This has to happen here rather than at any input boundary, because the two
 * untrusted sources reach a cell by different routes and only meet at
 * {@link toCsv}:
 *
 *  - Values projected from the PDF (`pic`, `aircraftReg`, `aircraftType`)
 *    never pass through a validator at all.
 *  - Column headers come from the column mapper, including a mapping JSON
 *    imported from a file, where `validateMapping` accepts any string.
 *
 * A leg is a plausible carrier: a crafted PDF can put `=HYPERLINK(…)` in a
 * crew-name column, and the user's next step is to open the CSV.
 */
function neutraliseFormula(value: string): string {
  return FORMULA_LEAD.test(value) ? `'${value}` : value;
}

/**
 * RFC 4180 CSV escaping, plus formula neutralisation. Wrap in quotes if the
 * value contains the delimiter, a quote, or a newline. Quotes inside are
 * doubled.
 */
export function csvEscape(value: string, delimiter: string): string {
  if (value === '') return '';
  const safe = neutraliseFormula(value);
  if (safe.includes(delimiter) || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function toCsv(rows: string[][], delimiter: string): string {
  return rows
    .map((row) => row.map((c) => csvEscape(c, delimiter)).join(delimiter))
    .join('\r\n');
}
