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

/* ------------ structural validator ------------ */

const VALID_DATE_FORMATS = new Set(['iso', 'us', 'eu']);
const VALID_TIME_FORMATS = new Set(['hhmm', 'decimal']);
const VALID_DELIMITERS = new Set([',', ';', '\t']);

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Structurally validate an unknown value as a {@link ColumnMapping}.
 * Returns the value (narrowed) on success, or null on any structural
 * defect. Unknown keys at any level are dropped silently — the format
 * stays forward-compatible with future adapter versions.
 *
 * Used by both `loadMapping()` (localStorage path) and
 * ColumnMapperModal's import-JSON flow. Replaces the previous
 * 'JSON.parse + cast' which would propagate garbage state.
 */
export function validateMapping(input: unknown): ColumnMapping | null {
  if (!isObject(input)) return null;
  if (typeof input.adapterId !== 'string' || input.adapterId.length === 0) return null;

  if (!Array.isArray(input.order)) return null;
  const order: string[] = [];
  for (const entry of input.order) {
    if (typeof entry !== 'string') return null;
    order.push(entry);
  }

  if (!isObject(input.overrides)) return null;
  const overrides: Record<string, ColumnOverride> = {};
  for (const [key, raw] of Object.entries(input.overrides)) {
    if (!isObject(raw)) return null;
    if (typeof raw.id !== 'string') return null;
    const ov: ColumnOverride = { id: raw.id };
    if (typeof raw.header === 'string') ov.header = raw.header;
    if (typeof raw.hidden === 'boolean') ov.hidden = raw.hidden;
    overrides[key] = ov;
  }

  if (!isObject(input.options)) return null;
  const options: ExportOptions = {};
  if (typeof input.options.dateFormat === 'string' && VALID_DATE_FORMATS.has(input.options.dateFormat)) {
    options.dateFormat = input.options.dateFormat as ExportOptions['dateFormat'];
  }
  if (typeof input.options.timeFormat === 'string' && VALID_TIME_FORMATS.has(input.options.timeFormat)) {
    options.timeFormat = input.options.timeFormat as ExportOptions['timeFormat'];
  }
  if (typeof input.options.delimiter === 'string' && VALID_DELIMITERS.has(input.options.delimiter)) {
    options.delimiter = input.options.delimiter as ExportOptions['delimiter'];
  }
  if (typeof input.options.excludeSimulator === 'boolean') {
    options.excludeSimulator = input.options.excludeSimulator;
  }

  return { adapterId: input.adapterId, order, overrides, options };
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
    const parsed = validateMapping(JSON.parse(raw));
    if (!parsed || parsed.adapterId !== adapterId) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Persist a mapping. Returns false when it could not be stored.
 *
 * `setItem` throws on quota exhaustion and in some privacy modes, and this
 * is called straight from the column mapper's Save handler — so an
 * unguarded throw escaped a React event handler into the ErrorBoundary and
 * replaced the whole page, losing the user's parsed legs because a
 * *preference* could not be saved. The read path was already guarded; this
 * is the same treatment.
 */
export function saveMapping(
  mapping: ColumnMapping,
  storage: StorageLike | null = safeStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_PREFIX + mapping.adapterId, JSON.stringify(mapping));
    return true;
  } catch {
    return false;
  }
}

/** Forget a saved mapping. Returns false when storage refused. */
export function clearMapping(
  adapterId: string,
  storage: StorageLike | null = safeStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_PREFIX + adapterId);
    return true;
  } catch {
    return false;
  }
}
