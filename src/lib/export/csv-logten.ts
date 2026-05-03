/**
 * LogTen Pro CSV export profile.
 *
 * Column schema based on LogTen Pro's documented import columns. Headers
 * are the names LogTen recognises out of the box. Users can rename any
 * header in the column-mapper modal if they've customised their LogTen
 * fields locally.
 *
 * Column order chosen to match the most common LogTen import flow:
 * date &rarr; flight number &rarr; route &rarr; times &rarr; aircraft
 * &rarr; PIC / pilot function &rarr; landings &rarr; remarks.
 */

import type { ColumnSpec } from './types';
import { makeCsvAdapter } from './csv-adapter';
import { formatDate, formatDistance, formatLandings, formatTime } from './format';

const columns: ColumnSpec[] = [
  { id: 'date', header: 'Date', project: (l, o) => formatDate(l.date, o.dateFormat) },
  { id: 'flightNumber', header: 'Flight Number', project: (l) => l.flightNumber ?? '' },
  { id: 'from', header: 'From', project: (l) => l.from },
  { id: 'to', header: 'To', project: (l) => l.to },
  { id: 'out', header: 'Out', project: (l, o) => formatTime(l.outUtc, o.timeFormat) },
  { id: 'in', header: 'In', project: (l, o) => formatTime(l.inUtc, o.timeFormat) },
  { id: 'totalTime', header: 'Total Time', project: (l, o) => formatTime(l.totalTime, o.timeFormat) },
  { id: 'night', header: 'Night', project: (l, o) => formatTime(l.night, o.timeFormat) },
  { id: 'ifr', header: 'Actual Instrument', project: (l, o) => formatTime(l.ifr, o.timeFormat) },
  { id: 'aircraftType', header: 'Aircraft Type', project: (l) => l.aircraftType },
  { id: 'aircraftReg', header: 'Aircraft ID', project: (l) => l.aircraftReg },
  { id: 'pic', header: 'PIC Name', project: (l) => l.pic ?? '' },
  { id: 'pilotFunction', header: 'Pilot Function', project: (l) => l.pilotFunction },
  { id: 'pilotFlying', header: 'Pilot Flying', project: (l) => (l.pilotFlying ? '1' : '0') },
  { id: 'dayLandings', header: 'Day Landings', project: (l) => formatLandings(l.dayLandings) },
  { id: 'nightLandings', header: 'Night Landings', project: (l) => formatLandings(l.nightLandings) },
  { id: 'distance', header: 'Distance', project: (l) => formatDistance(l.distanceNm) },
  { id: 'remarks', header: 'Remarks', project: (l) => l.remarks ?? '' },
];

export const csvLogten = makeCsvAdapter({
  id: 'csv-logten',
  label: 'LogTen Pro (CSV)',
  columns,
});
