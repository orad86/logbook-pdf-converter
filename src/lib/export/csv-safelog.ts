/**
 * Safelog CSV export profile (best-effort).
 *
 * Safelog (by Dauntless Software) does not publish a fixed CSV column
 * spec &mdash; their importer generates a per-account .csv template that
 * reflects which optional fields the user has enabled in their logbook.
 * The importer is described as a flexible matcher rather than a rigid
 * schema. Source: https://www.safelogweb.com/FAQ/ and
 * https://www.dauntless-soft.com/helpdesk/phraseview.asp?PID=791
 *
 * This profile ships the most-likely-recognised header set used by the
 * Dauntless ecosystem (Safelog desktop, SafelogWeb, Logbook Pro): a
 * superset of common pilot CSV fields with PascalCase headers without
 * spaces. If your account's template uses different names, rename them
 * once via the column-mapper modal &mdash; the change persists per
 * profile in localStorage.
 */

import type { ColumnSpec } from './types';
import { makeCsvAdapter } from './csv-adapter';
import { formatDate, formatLandings, formatTime } from './format';

const columns: ColumnSpec[] = [
  { id: 'date', header: 'FlightDate', project: (l, o) => formatDate(l.date, o.dateFormat) },
  { id: 'aircraftReg', header: 'AircraftIdent', project: (l) => l.aircraftReg },
  { id: 'aircraftType', header: 'AircraftType', project: (l) => l.aircraftType },
  { id: 'from', header: 'From', project: (l) => l.from },
  { id: 'to', header: 'To', project: (l) => l.to },
  { id: 'route', header: 'Route', project: (l) => `${l.from} ${l.to}` },
  { id: 'timeOut', header: 'TimeOut', project: (l, o) => formatTime(l.outUtc, o.timeFormat) },
  { id: 'timeIn', header: 'TimeIn', project: (l, o) => formatTime(l.inUtc, o.timeFormat) },
  { id: 'totalTime', header: 'TotalTime', project: (l, o) => formatTime(l.totalTime, o.timeFormat) },
  { id: 'night', header: 'Night', project: (l, o) => formatTime(l.night, o.timeFormat) },
  { id: 'actualInstrument', header: 'ActualInstrument', project: (l, o) => formatTime(l.ifr, o.timeFormat) },
  { id: 'dayLandings', header: 'DayLandings', project: (l) => formatLandings(l.dayLandings) },
  { id: 'nightLandings', header: 'NightLandings', project: (l) => formatLandings(l.nightLandings) },
  {
    id: 'pic',
    header: 'PIC',
    project: (l, o) => (l.pilotFunction === 'PIC' ? formatTime(l.totalTime, o.timeFormat) : ''),
  },
  {
    id: 'sic',
    header: 'SIC',
    project: (l, o) => (l.pilotFunction === 'PIC' || l.pilotFunction === 'OTHER' ? '' : formatTime(l.totalTime, o.timeFormat)),
  },
  { id: 'picName', header: 'PICName', project: (l) => l.pic ?? '' },
  { id: 'flightNumber', header: 'FlightNumber', project: (l) => l.flightNumber ?? '' },
  { id: 'remarks', header: 'Remarks', project: (l) => l.remarks ?? '' },
];

export const csvSafelog = makeCsvAdapter({
  id: 'csv-safelog',
  label: 'Safelog (CSV)',
  columns,
});
