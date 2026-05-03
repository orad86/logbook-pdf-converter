/**
 * ForeFlight Logbook CSV export profile.
 *
 * Column schema based on ForeFlight's documented Logbook CSV import.
 * ForeFlight expects 'YYYY-MM-DD' dates and decimal hours by default;
 * those are this profile's defaults via the column projectors.
 *
 * The ForeFlight import accepts more fields than this list (full
 * approach/condition breakdowns, instructor names, etc.) which simply
 * land as blanks for our two reference PDFs &mdash; users can extend the
 * profile via the column-mapper UI when they have richer source data.
 */

import type { ColumnSpec } from './types';
import { makeCsvAdapter } from './csv-adapter';
import { formatDate, formatDistance, formatLandings, formatTime } from './format';

const columns: ColumnSpec[] = [
  { id: 'date', header: 'Date', project: (l, o) => formatDate(l.date, o.dateFormat) },
  { id: 'aircraftType', header: 'AircraftType', project: (l) => l.aircraftType },
  { id: 'aircraftReg', header: 'AircraftID', project: (l) => l.aircraftReg },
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
  { id: 'pic', header: 'PIC', project: (l) => l.pic ?? '' },
  { id: 'sic', header: 'SIC', project: (l) => (l.pilotFunction === 'PIC' ? '' : 'Self') },
  { id: 'flightNumber', header: 'FlightNumber', project: (l) => l.flightNumber ?? '' },
  { id: 'distance', header: 'DistanceNM', project: (l) => formatDistance(l.distanceNm) },
  { id: 'remarks', header: 'PilotComments', project: (l) => l.remarks ?? '' },
];

export const csvForeflight = makeCsvAdapter({
  id: 'csv-foreflight',
  label: 'ForeFlight Logbook (CSV)',
  columns,
});
