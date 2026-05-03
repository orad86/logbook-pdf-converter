import { describe, it, expect } from 'vitest';
import { csvSafelog } from './csv-safelog';
import type { FlightLeg } from '@/types/flight';

const flight: FlightLeg = {
  date: '2026-01-05',
  from: 'AAAA',
  to: 'BBBB',
  outUtc: '06:55',
  inUtc: '08:05',
  nextDayArrival: false,
  totalTime: '01:10',
  ifr: '00:55',
  aircraftType: 'GEN1',
  aircraftReg: 'XX-AAA',
  pic: 'Coma',
  pilotFunction: 'FO',
  pilotFlying: true,
  dayLandings: 1,
  flightNumber: 'XXAAA',
  isSimulator: false,
};

const blobText = (b: Blob) => new Response(b).text();

describe('csv-safelog', () => {
  it('uses Safelog/Dauntless PascalCase column names', async () => {
    const csv = await blobText(csvSafelog.format([flight]));
    const header = csv.split('\r\n')[0]!;
    expect(header).toContain('FlightDate');
    expect(header).toContain('AircraftIdent');
    expect(header).toContain('AircraftType');
    expect(header).toContain('TotalTime');
    expect(header).toContain('ActualInstrument');
    expect(header).toContain('PICName');
  });

  it('routes block time to PIC vs SIC by pilot function', async () => {
    const pic: FlightLeg = { ...flight, pilotFunction: 'PIC' };
    const csvPic = await blobText(csvSafelog.format([pic]));
    const csvFo = await blobText(csvSafelog.format([flight]));
    // PIC row: PIC column has 01:10, SIC empty.
    expect(csvPic).toMatch(/,01:10,,Coma,/);
    // FO row: PIC empty, SIC has 01:10.
    expect(csvFo).toMatch(/,,01:10,Coma,/);
  });

  it('emits the route column', async () => {
    const csv = await blobText(csvSafelog.format([flight]));
    expect(csv).toContain('AAAA BBBB');
  });
});
