import { describe, it, expect } from 'vitest';
import {
  applyMapping,
  defaultMappingFor,
  loadMapping,
  resolveColumns,
  saveMapping,
  clearMapping,
  validateMapping,
  type ColumnMapping,
} from './custom-mapping';
import { csvLogten } from './csv-logten';
import { csvForeflight } from './csv-foreflight';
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

const blobText = (b: Blob) => b.text();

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
      // Uses csvForeflight as the base adapter because it honours the
      // caller's dateFormat / timeFormat options. (csvLogten intentionally
      // ignores them &mdash; LogTen Pro's importer requires fixed formats.)
      const mapping: ColumnMapping = {
        adapterId: csvForeflight.id,
        order: ['date', 'from', 'to', 'totalTime'],
        overrides: {
          date: { id: 'date', header: 'FlightDate' },
          totalTime: { id: 'totalTime', header: 'BlockTime' },
        },
        options: { dateFormat: 'eu', timeFormat: 'decimal', delimiter: ';' },
      };
      const csv = await blobText(applyMapping(csvForeflight, mapping).format([flight]));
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

    it('returns null on JSON with the wrong shape', () => {
      const storage = new MemStorage();
      storage.store.set('logbook-mapping/csv-logten', JSON.stringify({ random: 'object' }));
      expect(loadMapping(csvLogten.id, storage)).toBeNull();
    });
  });

  describe('validateMapping', () => {
    const valid: ColumnMapping = {
      adapterId: 'csv-logten',
      order: ['date', 'from'],
      overrides: { date: { id: 'date', header: 'FlightDate' } },
      options: { dateFormat: 'iso', timeFormat: 'hhmm', delimiter: ',', excludeSimulator: true },
    };

    it('accepts a valid mapping unchanged in shape', () => {
      const r = validateMapping(JSON.parse(JSON.stringify(valid)));
      expect(r).toEqual(valid);
    });

    it('rejects null / non-object input', () => {
      expect(validateMapping(null)).toBeNull();
      expect(validateMapping('a string')).toBeNull();
      expect(validateMapping(42)).toBeNull();
      expect(validateMapping([])).toBeNull();
    });

    it('rejects when adapterId is missing or empty', () => {
      expect(validateMapping({ ...valid, adapterId: '' })).toBeNull();
      const { adapterId: _, ...withoutId } = valid;
      expect(validateMapping(withoutId)).toBeNull();
    });

    it('rejects non-string entries in order array', () => {
      expect(validateMapping({ ...valid, order: ['date', 42] })).toBeNull();
    });

    it('rejects malformed overrides (missing id or wrong shape)', () => {
      expect(validateMapping({ ...valid, overrides: { date: { foo: 'bar' } } })).toBeNull();
      expect(validateMapping({ ...valid, overrides: { date: 'not-an-object' } })).toBeNull();
    });

    it('drops invalid option values silently (forward-compat)', () => {
      const r = validateMapping({
        ...valid,
        options: { dateFormat: 'made-up', timeFormat: 'hhmm', delimiter: ',', excludeSimulator: true },
      });
      expect(r).not.toBeNull();
      expect(r!.options.dateFormat).toBeUndefined();
      expect(r!.options.timeFormat).toBe('hhmm');
    });

    it('drops unknown extra fields silently', () => {
      const r = validateMapping({ ...valid, extra: 'thing', overrides: { ...valid.overrides, x: { id: 'x', somethingElse: 1 } } });
      expect(r).not.toBeNull();
      expect((r as unknown as { extra?: string }).extra).toBeUndefined();
    });
  });
});
