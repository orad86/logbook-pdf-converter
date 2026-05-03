import { describe, it, expect } from 'vitest';
import {
  applyMapping,
  defaultMappingFor,
  loadMapping,
  resolveColumns,
  saveMapping,
  clearMapping,
  type ColumnMapping,
} from './custom-mapping';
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
  aircraftType: 'C650',
  aircraftReg: '4X-CZB',
  pic: 'PILOTA',
  pilotFunction: 'FO',
  pilotFlying: true,
  dayLandings: 1,
  isSimulator: false,
};

const blobText = (b: Blob) => new Response(b).text();

class MemStorage {
  store = new Map<string, string>();
  getItem(k: string) {
    return this.store.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.store.set(k, v);
  }
  removeItem(k: string) {
    this.store.delete(k);
  }
}

describe('column mapping', () => {
  describe('resolveColumns', () => {
    it('returns the default order when mapping is fresh', () => {
      const cols = resolveColumns(csvLogten, defaultMappingFor(csvLogten));
      expect(cols.map((c) => c.id)).toEqual(csvLogten.columns.map((c) => c.id));
    });

    it('honours a partial reorder and appends the rest', () => {
      const mapping: ColumnMapping = {
        adapterId: csvLogten.id,
        order: ['totalTime', 'date'],
        overrides: {},
        options: {},
      };
      const ids = resolveColumns(csvLogten, mapping).map((c) => c.id);
      expect(ids[0]).toBe('totalTime');
      expect(ids[1]).toBe('date');
      // remainder is the rest of the default order
      expect(ids.length).toBe(csvLogten.columns.length);
    });

    it('hides columns marked hidden', () => {
      const mapping: ColumnMapping = {
        adapterId: csvLogten.id,
        order: csvLogten.columns.map((c) => c.id),
        overrides: { remarks: { id: 'remarks', hidden: true } },
        options: {},
      };
      const ids = resolveColumns(csvLogten, mapping).map((c) => c.id);
      expect(ids).not.toContain('remarks');
    });

    it('renames headers via overrides', () => {
      const mapping: ColumnMapping = {
        adapterId: csvLogten.id,
        order: ['date'],
        overrides: { date: { id: 'date', header: 'FlightDate' } },
        options: {},
      };
      const cols = resolveColumns(csvLogten, mapping);
      expect(cols[0]!.header).toBe('FlightDate');
    });

    it('drops unknown ids silently (forward-compat)', () => {
      const mapping: ColumnMapping = {
        adapterId: csvLogten.id,
        order: ['date', 'doesNotExist'],
        overrides: {},
        options: {},
      };
      const ids = resolveColumns(csvLogten, mapping).map((c) => c.id);
      expect(ids).not.toContain('doesNotExist');
    });
  });

  describe('applyMapping', () => {
    it('produces a CSV using the customised columns + options', async () => {
      const mapping: ColumnMapping = {
        adapterId: csvLogten.id,
        order: ['date', 'from', 'to', 'totalTime'],
        overrides: {
          date: { id: 'date', header: 'FlightDate' },
          totalTime: { id: 'totalTime', header: 'BlockTime' },
        },
        options: { dateFormat: 'eu', timeFormat: 'decimal', delimiter: ';' },
      };
      const csv = await blobText(applyMapping(csvLogten, mapping).format([flight]));
      const lines = csv.split('\r\n');
      // Header reflects renames + delimiter + only the 4 ordered ids
      // (the rest fall in after, but headers we asserted are the renamed ones)
      expect(lines[0]!.startsWith('FlightDate;From;To;BlockTime;')).toBe(true);
      // Date in EU format, time in decimal
      expect(lines[1]).toContain('05/01/2026');
      expect(lines[1]).toContain('1.17');
    });

    it('does not mutate the base adapter', () => {
      const headersBefore = csvLogten.columns.map((c) => c.header);
      applyMapping(csvLogten, {
        adapterId: csvLogten.id,
        order: ['date'],
        overrides: { date: { id: 'date', header: 'X' } },
        options: {},
      });
      expect(csvLogten.columns.map((c) => c.header)).toEqual(headersBefore);
    });
  });

  describe('persistence', () => {
    it('saves and loads from a localStorage-shaped store', () => {
      const storage = new MemStorage();
      const mapping = defaultMappingFor(csvLogten);
      saveMapping(mapping, storage);
      const loaded = loadMapping(csvLogten.id, storage);
      expect(loaded?.adapterId).toBe(csvLogten.id);
      expect(loaded?.order).toEqual(mapping.order);
    });

    it('returns null when storage is empty', () => {
      expect(loadMapping(csvLogten.id, new MemStorage())).toBeNull();
    });

    it('clears a saved mapping', () => {
      const storage = new MemStorage();
      saveMapping(defaultMappingFor(csvLogten), storage);
      clearMapping(csvLogten.id, storage);
      expect(loadMapping(csvLogten.id, storage)).toBeNull();
    });

    it('returns null on corrupt JSON', () => {
      const storage = new MemStorage();
      storage.store.set('logbook-mapping/csv-logten', '{not json');
      expect(loadMapping(csvLogten.id, storage)).toBeNull();
    });
  });
});
