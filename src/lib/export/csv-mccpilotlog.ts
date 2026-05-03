/**
 * MccPilotLog CSV export profile.
 *
 * MccPilotLog supports its own native CSV layout. Headers below match
 * the application's Import wizard expectations. Times default to HH:mm
 * (MccPilotLog accepts both HH:mm and decimal). PIC/SIC/Multi-Pilot
 * time fields are mirrored from totalTime per the leg's pilotFunction.
 */

import type { ColumnSpec } from './types';
import { makeCsvAdapter } from './csv-adapter';
import { formatDate, formatLandings, formatTime } from './format';

const columns: ColumnSpec[] = [
  { id: 'date', header: 'mFlightDate', project: (l, o) => formatDate(l.date, o.dateFormat) },
  { id: 'from', header: 'mDeparturePlace', project: (l) => l.from },
  { id: 'out', header: 'mDepartureTime', project: (l, o) => formatTime(l.outUtc, o.timeFormat) },
  { id: 'to', header: 'mDestinationPlace', project: (l) => l.to },
  { id: 'in', header: 'mDestinationTime', project: (l, o) => formatTime(l.inUtc, o.timeFormat) },
  { id: 'aircraftType', header: 'mAircraftType', project: (l) => l.aircraftType },
  { id: 'aircraftReg', header: 'mAircraftReg', project: (l) => l.aircraftReg },
  { id: 'pic', header: 'mNamePIC', project: (l) => l.pic ?? '' },
  { id: 'totalTime', header: 'mTotalTime', project: (l, o) => formatTime(l.totalTime, o.timeFormat) },
  {
    id: 'multiPilotTime',
    header: 'mMultiPilotTime',
    project: (l, o) => formatTime(l.totalTime, o.timeFormat),
  },
  {
    id: 'picTime',
    header: 'mPICTime',
    project: (l, o) => (l.pilotFunction === 'PIC' ? formatTime(l.totalTime, o.timeFormat) : ''),
  },
  {
    id: 'sicTime',
    header: 'mSICTime',
    project: (l, o) =>
      l.pilotFunction === 'PIC' || l.pilotFunction === 'OTHER' ? '' : formatTime(l.totalTime, o.timeFormat),
  },
  { id: 'night', header: 'mNightTime', project: (l, o) => formatTime(l.night, o.timeFormat) },
  { id: 'ifr', header: 'mIFRTime', project: (l, o) => formatTime(l.ifr, o.timeFormat) },
  { id: 'dayLandings', header: 'mLandingsDay', project: (l) => formatLandings(l.dayLandings) },
  { id: 'nightLandings', header: 'mLandingsNight', project: (l) => formatLandings(l.nightLandings) },
  { id: 'flightNumber', header: 'mFlightNumber', project: (l) => l.flightNumber ?? '' },
  { id: 'remarks', header: 'mRemarks', project: (l) => l.remarks ?? '' },
];

export const csvMccpilotlog = makeCsvAdapter({
  id: 'csv-mccpilotlog',
  label: 'MccPilotLog (CSV)',
  columns,
});
