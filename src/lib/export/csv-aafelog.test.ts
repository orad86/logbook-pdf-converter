import { describe, it, expect } from 'vitest';
import { csvAafelog } from './csv-aafelog';
import type { FlightLeg } from '@/types/flight';

const flight: FlightLeg = {
  date: '2026-01-05',
  from: 'AAAA',
  to: 'BBBB',
  outUtc: '06:55',
  inUtc: '08:05',
  nextDayArrival: false,
  totalTime: '01:10',
  aircraftType: 'GEN1',
  aircraftReg: 'XX-AAA',
  pic: 'PILOTA',
  pilotFunction: 'FO',
  pilotFlying: true,
  dayLandings: 1,
  isSimulator: false,
};

const blobText = (b: Blob) => new Response(b).text();

describe('csv-aafelog', () => {
  it('uses semicolons by default', async () => {
    const csv = await blobText(csvAafelog.format([flight]));
    expect(csv.split('\r\n')[0]!).toContain('Date;From;To');
  });

  it('emits PF / PM for pilotFlying boolean', async () => {
    const csv = await blobText(csvAafelog.format([flight, { ...flight, pilotFlying: false }]));
    const lines = csv.split('\r\n');
    expect(lines[1]).toContain(';PF;');
    expect(lines[2]).toContain(';PM;');
  });

  it('lets the caller override delimiter', async () => {
    const csv = await blobText(csvAafelog.format([flight], { delimiter: ',' }));
    expect(csv.split('\r\n')[0]!).toContain('Date,From,To');
  });
});
