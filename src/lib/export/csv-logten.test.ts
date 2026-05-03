import { describe, it, expect } from 'vitest';
import { csvLogten } from './csv-logten';
import type { FlightLeg } from '@/types/flight';

const flight: FlightLeg = {
  date: '2026-01-05',
  from: 'LLBG',
  to: 'HECA',
  outUtc: '06:55',
  inUtc: '08:05',
  nextDayArrival: false,
  totalTime: '01:10',
  night: undefined,
  ifr: '00:55',
  aircraftType: 'C650',
  aircraftReg: '4X-CZB',
  pic: 'PILOTA, FIRSTA',
  pilotFunction: 'FO',
  pilotFlying: true,
  dayLandings: 1,
  nightLandings: 0,
  flightNumber: '4XCZB',
  distanceNm: 212,
  isSimulator: false,
  remarks: 'COM REDACTED',
};

const sim: FlightLeg = {
  date: '2025-10-14',
  from: 'SIM',
  to: 'SIM',
  outUtc: '00:00',
  inUtc: '04:00',
  nextDayArrival: false,
  totalTime: '4:00',
  aircraftType: 'B744',
  aircraftReg: 'SIM',
  pilotFunction: 'OTHER',
  isSimulator: true,
  remarks: 'Simulator',
};

async function blobToText(b: Blob): Promise<string> {
  return new Response(b).text();
}

describe('csv-logten', () => {
  it('exposes the expected adapter shape', () => {
    expect(csvLogten.id).toBe('csv-logten');
    expect(csvLogten.fileExtension).toBe('csv');
    expect(csvLogten.mimeType).toContain('text/csv');
  });

  it('produces a header row + one data row per non-sim leg', async () => {
    const csv = await blobToText(csvLogten.format([flight, sim]));
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Date');
    expect(lines[0]).toContain('Aircraft ID');
    expect(lines[1]).toContain('LLBG');
    expect(lines[1]).toContain('4X-CZB');
  });

  it('includes simulator rows when excludeSimulator: false', async () => {
    const csv = await blobToText(csvLogten.format([flight, sim], { excludeSimulator: false }));
    expect(csv.split('\r\n')).toHaveLength(3);
  });

  it('respects timeFormat: decimal', async () => {
    const csv = await blobToText(csvLogten.format([flight], { timeFormat: 'decimal' }));
    expect(csv).toContain('1.17'); // 01:10 → 1.166... → 1.17
  });

  it('respects dateFormat: us', async () => {
    const csv = await blobToText(csvLogten.format([flight], { dateFormat: 'us' }));
    expect(csv).toContain('01/05/2026');
  });

  it('respects delimiter: ;', async () => {
    const csv = await blobToText(csvLogten.format([flight], { delimiter: ';' }));
    expect(csv.split('\r\n')[0]).toContain('Date;Flight Number');
  });

  it('quotes values containing the delimiter', async () => {
    const withComma: FlightLeg = { ...flight, remarks: 'foo, bar' };
    const csv = await blobToText(csvLogten.format([withComma]));
    expect(csv).toContain('"foo, bar"');
  });

  it('emits Pilot Flying as 1 / 0', async () => {
    const csv = await blobToText(csvLogten.format([flight, { ...flight, pilotFlying: false }], { excludeSimulator: false }));
    const lines = csv.split('\r\n');
    expect(lines[1]!.endsWith('COM REDACTED')).toBe(true);
    expect(lines[1]).toMatch(/,1,/); // pilotFlying = 1
    expect(lines[2]).toMatch(/,0,/); // pilotFlying = 0
  });
});
