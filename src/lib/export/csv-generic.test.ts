import { describe, it, expect } from 'vitest';
import { csvGeneric } from './csv-generic';
import { jsonOutput } from './json';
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
  pilotFunction: 'FO',
  pilotFlying: true,
  dayLandings: 1,
  isSimulator: false,
};

const blobText = (b: Blob) => new Response(b).text();

describe('csv-generic', () => {
  it('headers exactly match FlightLeg field names (round-trip friendly)', async () => {
    const csv = await blobText(csvGeneric.format([flight]));
    const header = csv.split('\r\n')[0]!;
    expect(header).toBe(
      'date,from,to,outUtc,inUtc,nextDayArrival,totalTime,night,ifr,aircraftType,aircraftReg,pic,sic,pilotFunction,pilotFlying,dayLandings,nightLandings,flightNumber,distanceNm,isSimulator,remarks',
    );
  });

  it('emits every field even when undefined (as empty string)', async () => {
    const csv = await blobText(csvGeneric.format([flight]));
    const cols = csv.split('\r\n')[1]!.split(',');
    expect(cols).toHaveLength(21);
  });

  it('round-trips leg.sic', async () => {
    const withCrew: FlightLeg = { ...flight, pic: 'Koren', sic: 'Noami' };
    const csv = await blobText(csvGeneric.format([withCrew]));
    const cells = csv.split('\r\n')[1]!.split(',');
    const header = csv.split('\r\n')[0]!.split(',');
    expect(cells[header.indexOf('pic')]).toBe('Koren');
    expect(cells[header.indexOf('sic')]).toBe('Noami');
  });
});

describe('json output', () => {
  it('is valid JSON of the input legs', async () => {
    const text = await blobText(jsonOutput.format([flight]));
    const parsed = JSON.parse(text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({ date: '2026-01-05', from: 'AAAA', to: 'BBBB' });
  });

  it('honours excludeSimulator', async () => {
    const sim = { ...flight, isSimulator: true };
    const text = await blobText(jsonOutput.format([flight, sim], { excludeSimulator: true }));
    expect(JSON.parse(text)).toHaveLength(1);
  });

  it('uses .json extension and json MIME type', () => {
    expect(jsonOutput.fileExtension).toBe('json');
    expect(jsonOutput.mimeType).toContain('application/json');
  });
});
