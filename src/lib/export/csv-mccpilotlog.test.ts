import { describe, it, expect } from 'vitest';
import { csvMccpilotlog } from './csv-mccpilotlog';
import type { FlightLeg } from '@/types/flight';

const baseLeg: FlightLeg = {
  date: '2026-01-05',
  from: 'LLBG',
  to: 'HECA',
  outUtc: '06:55',
  inUtc: '08:05',
  nextDayArrival: false,
  totalTime: '01:10',
  aircraftType: 'C650',
  aircraftReg: '4X-CZB',
  pic: 'PILOTA',
  pilotFunction: 'FO',
  dayLandings: 1,
  isSimulator: false,
};
const blobText = (b: Blob) => new Response(b).text();

describe('csv-mccpilotlog', () => {
  it('uses MccPilotLog `m*` column names', async () => {
    const csv = await blobText(csvMccpilotlog.format([baseLeg]));
    const header = csv.split('\r\n')[0]!;
    expect(header).toContain('mFlightDate');
    expect(header).toContain('mNamePIC');
    expect(header).toContain('mTotalTime');
    expect(header).toContain('mMultiPilotTime');
  });

  it('routes time to PIC vs SIC fields by pilot function', async () => {
    const pic: FlightLeg = { ...baseLeg, pilotFunction: 'PIC' };
    const fo: FlightLeg = { ...baseLeg, pilotFunction: 'FO' };
    const csvPic = await blobText(csvMccpilotlog.format([pic]));
    const csvFo = await blobText(csvMccpilotlog.format([fo]));
    // Header order: mPICTime is column index 10, mSICTime is index 11.
    const picCols = csvPic.split('\r\n')[1]!.split(',');
    const foCols = csvFo.split('\r\n')[1]!.split(',');
    expect(picCols[10]).toBe('01:10'); // PIC time set
    expect(picCols[11]).toBe(''); // SIC time empty
    expect(foCols[10]).toBe(''); // PIC empty
    expect(foCols[11]).toBe('01:10'); // SIC time set
  });
});
