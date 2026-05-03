/**
 * AAFelog CSV export profile.
 *
 * AAFelog accepts a flexible CSV import; the column set below mirrors
 * the app's default column display so users can map straight in. The
 * profile uses a semicolon delimiter by default since AAFelog's locale
 * commonly assumes that &mdash; users can flip back to comma in the
 * column-mapper UI.
 */

import type { ColumnSpec, OutputAdapter, ExportOptions } from './types';
import { withDefaults } from './types';
import { makeCsvAdapter } from './csv-adapter';
import { formatDate, formatLandings, formatTime } from './format';

const columns: ColumnSpec[] = [
  { id: 'date', header: 'Date', project: (l, o) => formatDate(l.date, o.dateFormat) },
  { id: 'from', header: 'From', project: (l) => l.from },
  { id: 'to', header: 'To', project: (l) => l.to },
  { id: 'out', header: 'Off', project: (l, o) => formatTime(l.outUtc, o.timeFormat) },
  { id: 'in', header: 'On', project: (l, o) => formatTime(l.inUtc, o.timeFormat) },
  { id: 'totalTime', header: 'Block', project: (l, o) => formatTime(l.totalTime, o.timeFormat) },
  { id: 'aircraftType', header: 'Type', project: (l) => l.aircraftType },
  { id: 'aircraftReg', header: 'Registration', project: (l) => l.aircraftReg },
  { id: 'pic', header: 'PIC', project: (l) => l.pic ?? '' },
  { id: 'pilotFunction', header: 'Function', project: (l) => l.pilotFunction },
  { id: 'pilotFlying', header: 'PF', project: (l) => (l.pilotFlying ? 'PF' : 'PM') },
  { id: 'night', header: 'Night', project: (l, o) => formatTime(l.night, o.timeFormat) },
  { id: 'ifr', header: 'IFR', project: (l, o) => formatTime(l.ifr, o.timeFormat) },
  { id: 'dayLandings', header: 'LDG_Day', project: (l) => formatLandings(l.dayLandings) },
  { id: 'nightLandings', header: 'LDG_Night', project: (l) => formatLandings(l.nightLandings) },
  { id: 'flightNumber', header: 'Flight', project: (l) => l.flightNumber ?? '' },
  { id: 'remarks', header: 'Remarks', project: (l) => l.remarks ?? '' },
];

const baseAdapter = makeCsvAdapter({
  id: 'csv-aafelog',
  label: 'AAFelog (CSV, semicolon)',
  columns,
});

/** AAFelog defaults to ';' delimiter; we override the base format() so
 *  the user gets the right delimiter without remembering to set it. */
export const csvAafelog: OutputAdapter = {
  ...baseAdapter,
  format(legs, opts: ExportOptions = {}) {
    return baseAdapter.format(legs, withDefaults({ delimiter: ';', ...opts }));
  },
};
