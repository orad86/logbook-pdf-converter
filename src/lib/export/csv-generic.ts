/**
 * Generic CSV profile &mdash; every FlightLeg field, no opinions.
 *
 * Use this when no built-in logbook profile fits or as the import to a
 * spreadsheet. Column names mirror FlightLeg field names exactly so the
 * round-trip (parse PDF &rarr; export &rarr; spreadsheet &rarr;
 * re-import) is unambiguous.
 */

import type { ColumnSpec } from './types';
import { makeCsvAdapter } from './csv-adapter';
import { formatDate, formatDistance, formatLandings, formatTime } from './format';

const columns: ColumnSpec[] = [
  { id: 'date', header: 'date', project: (l, o) => formatDate(l.date, o.dateFormat) },
  { id: 'from', header: 'from', project: (l) => l.from },
  { id: 'to', header: 'to', project: (l) => l.to },
  { id: 'outUtc', header: 'outUtc', project: (l, o) => formatTime(l.outUtc, o.timeFormat) },
  { id: 'inUtc', header: 'inUtc', project: (l, o) => formatTime(l.inUtc, o.timeFormat) },
  { id: 'nextDayArrival', header: 'nextDayArrival', project: (l) => (l.nextDayArrival ? '1' : '0') },
  { id: 'totalTime', header: 'totalTime', project: (l, o) => formatTime(l.totalTime, o.timeFormat) },
  { id: 'night', header: 'night', project: (l, o) => formatTime(l.night, o.timeFormat) },
  { id: 'ifr', header: 'ifr', project: (l, o) => formatTime(l.ifr, o.timeFormat) },
  { id: 'aircraftType', header: 'aircraftType', project: (l) => l.aircraftType },
  { id: 'aircraftReg', header: 'aircraftReg', project: (l) => l.aircraftReg },
  { id: 'pic', header: 'pic', project: (l) => l.pic ?? '' },
  { id: 'sic', header: 'sic', project: (l) => l.sic ?? '' },
  { id: 'pilotFunction', header: 'pilotFunction', project: (l) => l.pilotFunction },
  { id: 'pilotFlying', header: 'pilotFlying', project: (l) => (l.pilotFlying ? '1' : '0') },
  { id: 'dayLandings', header: 'dayLandings', project: (l) => formatLandings(l.dayLandings) },
  { id: 'nightLandings', header: 'nightLandings', project: (l) => formatLandings(l.nightLandings) },
  { id: 'flightNumber', header: 'flightNumber', project: (l) => l.flightNumber ?? '' },
  { id: 'distanceNm', header: 'distanceNm', project: (l) => formatDistance(l.distanceNm) },
  { id: 'isSimulator', header: 'isSimulator', project: (l) => (l.isSimulator ? '1' : '0') },
  { id: 'remarks', header: 'remarks', project: (l) => l.remarks ?? '' },
];

export const csvGeneric = makeCsvAdapter({
  id: 'csv-generic',
  label: 'Generic CSV (every field)',
  columns,
});
