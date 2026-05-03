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
 * RFC 4180 CSV escaping. Wrap in quotes if value contains delimiter,
 * quote, or newline. Quotes inside are doubled.
 */
export function csvEscape(value: string, delimiter: string): string {
  if (value === '') return '';
  if (value.includes(delimiter) || value.includes('"') || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function toCsv(rows: string[][], delimiter: string): string {
  return rows
    .map((row) => row.map((c) => csvEscape(c, delimiter)).join(delimiter))
    .join('\r\n');
}
