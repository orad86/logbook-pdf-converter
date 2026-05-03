/**
 * Custom column mapping engine.
 *
 * Each {@link OutputAdapter} ships a default `columns` order. The user
 * can customise that order, rename headers, hide columns, and add
 * columns from any unused FlightLeg field. The customisation is a
 * {@link ColumnMapping} value: serialisable, share-able, and persisted
 * to `localStorage` keyed by adapter id.
 *
 * applyMapping() returns a derived {@link OutputAdapter} that wraps the
 * base adapter's projectors but uses the user's column list and
 * options. The base adapter is not mutated.
 */

import type {
  ColumnSpec,
  ExportOptions,
  OutputAdapter,
} from './types';
import { withDefaults } from './types';
import { toCsv } from './format';

export interface ColumnOverride {
  /** ColumnSpec id from the base adapter (or a literal field name when
   *  the user adds a previously-hidden field). */
  id: string;
  /** Optional header override. Falls back to the base adapter's header. */
  header?: string;
  /** True hides the column. Default false. */
  hidden?: boolean;
}

export interface ColumnMapping {
  adapterId: string;
  /** Ordered list of column ids. Items not in the base adapter's list are
   *  ignored (forward-compat: removing a field doesn't break old mappings). */
  order: string[];
  /** Per-id overrides (header text, hidden flag). */
  overrides: Record<string, ColumnOverride>;
  /** Export options the user has set on this profile. */
  options: ExportOptions;
}

const STORAGE_PREFIX = 'logbook-mapping/';

export function emptyMapping(adapterId: string): ColumnMapping {
  return { adapterId, order: [], overrides: {}, options: {} };
}

export function defaultMappingFor(adapter: OutputAdapter): ColumnMapping {
  return {
    adapterId: adapter.id,
    order: adapter.columns.map((c) => c.id),
    overrides: {},
    options: {},
  };
}

/**
 * Resolve `mapping` against `adapter` to yield the actual column list
 * the export will use. Hidden columns are dropped. Unknown ids are
 * dropped silently (forward-compat). Columns the user hasn't ordered
 * are appended in the adapter's default order so a mapping that only
 * reorders the first three columns still exports the rest.
 */
export function resolveColumns(
  adapter: OutputAdapter,
  mapping: ColumnMapping,
): ColumnSpec[] {
  const byId = new Map(adapter.columns.map((c) => [c.id, c]));
  const ordered: ColumnSpec[] = [];
  const seen = new Set<string>();

  for (const id of mapping.order) {
    const base = byId.get(id);
    if (!base) continue;
    if (mapping.overrides[id]?.hidden) {
      seen.add(id);
      continue;
    }
    ordered.push({ ...base, header: mapping.overrides[id]?.header ?? base.header });
    seen.add(id);
  }

  for (const base of adapter.columns) {
    if (seen.has(base.id)) continue;
    if (mapping.overrides[base.id]?.hidden) continue;
    ordered.push({ ...base, header: mapping.overrides[base.id]?.header ?? base.header });
  }

  return ordered;
}

/**
 * Wrap `adapter` with `mapping`. The returned adapter has the same id,
 * MIME type, and extension &mdash; only column list and default options
 * differ. The base adapter is not mutated.
 */
export function applyMapping(
  adapter: OutputAdapter,
  mapping: ColumnMapping,
): OutputAdapter {
  const cols = resolveColumns(adapter, mapping);
  return {
    ...adapter,
    columns: cols,
    format(legs, opts: ExportOptions = {}) {
      const merged = withDefaults({ ...mapping.options, ...opts });
      const filtered = merged.excludeSimulator ? legs.filter((l) => !l.isSimulator) : legs;
      const rows: string[][] = [
        cols.map((c) => c.header),
        ...filtered.map((leg) => cols.map((c) => c.project(leg, merged))),
      ];
      const csv = toCsv(rows, merged.delimiter);
      return new Blob([csv], { type: adapter.mimeType });
    },
  };
}

/* ------------ persistence ------------ */

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function safeStorage(): StorageLike | null {
  if (typeof globalThis === 'undefined') return null;
  const ls = (globalThis as { localStorage?: StorageLike }).localStorage;
  return ls ?? null;
}

export function loadMapping(adapterId: string, storage: StorageLike | null = safeStorage()): ColumnMapping | null {
  if (!storage) return null;
  const raw = storage.getItem(STORAGE_PREFIX + adapterId);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ColumnMapping;
    if (parsed.adapterId !== adapterId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveMapping(mapping: ColumnMapping, storage: StorageLike | null = safeStorage()): void {
  if (!storage) return;
  storage.setItem(STORAGE_PREFIX + mapping.adapterId, JSON.stringify(mapping));
}

export function clearMapping(adapterId: string, storage: StorageLike | null = safeStorage()): void {
  if (!storage) return;
  storage.removeItem(STORAGE_PREFIX + adapterId);
}
