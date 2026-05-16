import { describe, it, expect } from 'vitest';
import { csvLogten } from './csv-logten';
import type { FlightLeg } from '@/types/flight';

const picFlight: FlightLeg = {
  date: '2025-06-01',
  from: 'LLBG',
  to: 'LYPG',
  outUtc: '04:10',
  inUtc: '07:20',
  nextDayArrival: false,
  totalTime: '03:10',
  aircraftType: 'C560',
  aircraftReg: '4X-CMC',
  pic: 'Koren',
  pilotFunction: 'PIC',
  dayLandings: 1,
  isSimulator: false,
};

const sicFlight: FlightLeg = {
  ...picFlight,
  date: '2025-06-03',
  from: 'LLBG',
  to: 'LBWN',
  outUtc: '06:05',
  inUtc: '08:15',
  totalTime: '02:10',
  aircraftType: 'C650',
  aircraftReg: '4X-CZB',
  pic: 'Tzalah',
  pilotFunction: 'SIC',
};

const sim: FlightLeg = {
  date: '2025-10-14',
  from: 'SIM',
  to: 'SIM',
  outUtc: '00:00',
  inUtc: '04:00',
  nextDayArrival: false,
  totalTime: '4:00',
  aircraftType: 'GEN2',
  aircraftReg: 'SIM',
  pilotFunction: 'OTHER',
  isSimulator: true,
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

  it('starts with a UTF-8 BOM (ef bb bf)', async () => {
    const blob = csvLogten.format([picFlight]);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xef, 0xbb, 0xbf]);
  });

  it('emits the exact header row LogTen accepts (incl. the "Airfraft" typo)', async () => {
    const csv = await blobToText(csvLogten.format([picFlight]));
    // Response.text() decoder strips a leading BOM, so split[0] is the
    // header string verbatim.
    expect(csv.split('\r\n')[0]).toBe(
      'DATE,Airfraft Type,Aircraft Id,#Flight,OUT,FROM,TO,In,Total Time,Day Ldg,PIC/P1 Crew,SIC/P2 Crew,SIC,PIC',
    );
  });

  it('matches the LogTen-accepted sample row byte-for-byte', async () => {
    const csv = await blobToText(csvLogten.format([picFlight]));
    const row = csv.split('\r\n')[1]!;
    expect(row).toBe('01-06-2025,C560,4X-CMC,,04:10,LLBG,LYPG,07:20,03:10,1,Koren,,,03:10');
  });

  it('formats date as DD-MM-YYYY regardless of dateFormat option', async () => {
    const iso = await blobToText(csvLogten.format([picFlight], { dateFormat: 'iso' }));
    const us = await blobToText(csvLogten.format([picFlight], { dateFormat: 'us' }));
    expect(iso.split('\r\n')[1]!.startsWith('01-06-2025,')).toBe(true);
    expect(us.split('\r\n')[1]!.startsWith('01-06-2025,')).toBe(true);
  });

  it('emits all times as HH:mm even when caller asks for decimal', async () => {
    const csv = await blobToText(csvLogten.format([picFlight], { timeFormat: 'decimal' }));
    const row = csv.split('\r\n')[1]!;
    expect(row).toContain(',04:10,LLBG,LYPG,07:20,03:10,');
    expect(row.endsWith(',Koren,,,03:10')).toBe(true);
  });

  it('puts total time in the PIC column for pilotFunction=PIC', async () => {
    const csv = await blobToText(csvLogten.format([picFlight]));
    const row = csv.split('\r\n')[1]!;
    expect(row.endsWith(',Koren,,,03:10')).toBe(true);
  });

  it('puts total time in the SIC column for SIC-like roles', async () => {
    const csv = await blobToText(csvLogten.format([sicFlight]));
    const row = csv.split('\r\n')[1]!;
    expect(row.endsWith(',Tzalah,,02:10,')).toBe(true);
  });

  it('puts total time in neither role column for pilotFunction=OTHER', async () => {
    const other: FlightLeg = { ...picFlight, pilotFunction: 'OTHER' };
    const csv = await blobToText(csvLogten.format([other]));
    const row = csv.split('\r\n')[1]!;
    expect(row.endsWith(',Koren,,,')).toBe(true);
  });

  it('populates SIC/P2 Crew from leg.sic', async () => {
    const withSic: FlightLeg = { ...picFlight, sic: 'Noami' };
    const csv = await blobToText(csvLogten.format([withSic]));
    const cells = csv.split('\r\n')[1]!.split(',');
    expect(cells[11]).toBe('Noami');
  });

  it('leaves SIC/P2 Crew empty when leg.sic is absent', async () => {
    const csv = await blobToText(csvLogten.format([picFlight]));
    const cells = csv.split('\r\n')[1]!.split(',');
    expect(cells[11]).toBe('');
  });

  it('matches the LogTen-accepted sample row with both crew names', async () => {
    const withSic: FlightLeg = { ...picFlight, sic: 'Noami' };
    const csv = await blobToText(csvLogten.format([withSic]));
    const row = csv.split('\r\n')[1]!;
    expect(row).toBe('01-06-2025,C560,4X-CMC,,04:10,LLBG,LYPG,07:20,03:10,1,Koren,Noami,,03:10');
  });

  it('excludes simulator rows by default', async () => {
    const csv = await blobToText(csvLogten.format([picFlight, sim]));
    expect(csv.split('\r\n')).toHaveLength(2);
  });

  it('includes simulator rows when excludeSimulator: false', async () => {
    const csv = await blobToText(csvLogten.format([picFlight, sim], { excludeSimulator: false }));
    expect(csv.split('\r\n')).toHaveLength(3);
  });

  it('quotes values containing the delimiter (e.g. PIC "Last, First")', async () => {
    const withComma: FlightLeg = { ...picFlight, pic: 'PILOTA, FIRSTA' };
    const csv = await blobToText(csvLogten.format([withComma]));
    expect(csv).toContain('"PILOTA, FIRSTA"');
  });
});
