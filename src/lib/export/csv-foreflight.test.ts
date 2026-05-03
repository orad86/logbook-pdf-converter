import { describe, it, expect } from 'vitest';
import { csvForeflight } from './csv-foreflight';
import type { FlightLeg } from '@/types/flight';

const flight: FlightLeg = {
  date: '2026-01-05',
  from: 'LLBG',
  to: 'HECA',
  outUtc: '06:55',
  inUtc: '08:05',
  nextDayArrival: false,
  totalTime: '01:10',
  ifr: '00:55',
  aircraftType: 'C650',
  aircraftReg: '4X-CZB',
  pic: 'PILOTA, FIRSTA',
  pilotFunction: 'FO',
  pilotFlying: true,
  dayLandings: 1,
  flightNumber: '4XCZB',
  distanceNm: 212,
  isSimulator: false,
};

const blobText = (b: Blob) => new Response(b).text();

describe('csv-foreflight', () => {
  it('uses ForeFlight column names', async () => {
    const csv = await blobText(csvForeflight.format([flight]));
    expect(csv.split('\r\n')[0]).toContain('AircraftType');
    expect(csv.split('\r\n')[0]).toContain('TotalTime');
    expect(csv.split('\r\n')[0]).toContain('ActualInstrument');
    expect(csv.split('\r\n')[0]).toContain('PilotComments');
  });

  it('emits the route column', async () => {
    const csv = await blobText(csvForeflight.format([flight]));
    expect(csv).toContain('LLBG HECA');
  });

  it("marks SIC: 'Self' when pilotFunction != PIC", async () => {
    const csv = await blobText(csvForeflight.format([flight]));
    const cols = csv.split('\r\n')[1]!.split(',');
    expect(cols).toContain('Self');
  });
});
