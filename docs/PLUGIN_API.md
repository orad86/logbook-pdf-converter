# Plugin API

Both sides of the converter are registries: a list of adapters that share a contract. Adding a new adapter is one new file plus one entry in the registry.

## InputAdapter (parsers)

```ts
// src/lib/parsers/types.ts
export interface InputAdapter {
  id: string;                                   // 'generic-logbook'
  label: string;                                // 'Generic flight logbook (auto-detected layout)'
  detect(doc: PdfDocument): number;             // 0..1 confidence
  parse(doc: PdfDocument): ParseResult;         // legs + warnings
}

export interface ParseResult {
  legs: FlightLeg[];
  warnings: ParseWarning[];                     // non-fatal; never throw
}
```

Rules:

- **`id` is forever.** It's used as the registry key and persisted in saved column mappings on the user's machine. Renaming it will silently invalidate everyone's saved configurations. Don't.
- **`detect()` is conservative.** Return `1.0` only when you're sure (multiple text markers + structural fingerprint). Return `< 0.5` when "probably not me". The dispatcher picks the highest score above `DETECT_THRESHOLD`; the user can manually override if no adapter is confident enough.
- **`parse()` never throws.** A malformed row produces a warning and is skipped. The user gets to see all warnings in the UI.
- **`parse()` is pure.** No I/O, no global state.

## OutputAdapter (exporters)

```ts
// src/lib/export/types.ts
export interface OutputAdapter {
  id: string;                                   // 'csv-logten'
  label: string;
  mimeType: string;                             // for the Blob
  fileExtension: string;                        // 'csv', 'json', no dot
  columns: ColumnSpec[];                        // default order
  format(legs: FlightLeg[], opts?: ExportOptions): Blob;
}

export interface ColumnSpec {
  id: string;                                   // stable, persisted
  header: string;                               // user-overridable
  project: (leg: FlightLeg, opts: Required<ExportOptions>) => string;
}
```

Rules:

- **`id` and column `id`s are forever.** Same reasoning as `InputAdapter.id` &mdash; saved mappings reference them.
- **`format()` is pure.** Same input + options always produces the same Blob bytes.
- **Use `makeCsvAdapter()`** if your output is CSV. It implements `format()` for you against the shared serializer in `src/lib/export/format.ts`. JSON / proprietary formats can implement `format()` directly (see `src/lib/export/json.ts`).

## Custom mapping

Users tweak any profile's columns at export time via the column-mapper UI. The shape:

```ts
export interface ColumnMapping {
  adapterId: string;
  order: string[];                              // ColumnSpec ids
  overrides: Record<string, ColumnOverride>;    // header rename / hidden flag
  options: ExportOptions;                       // date/time/delimiter/sim
}
```

`applyMapping(adapter, mapping)` returns a derived `OutputAdapter` that wraps the base adapter without mutating it. The base adapter stays the source of truth.

`resolveColumns()` is forward-compatible: unknown column ids are dropped silently and un-ordered columns append in the adapter's default order. So adding a new field in a minor model bump doesn't break existing user mappings &mdash; the new column just appears at the end of their layout.

Mappings persist to `localStorage` keyed by `adapterId`. They can be exported as JSON (download) and re-imported (upload), so users can share their tuned layouts.

## Registry

```ts
// src/lib/parsers/registry.ts
export const inputAdapters: InputAdapter[] = [
  genericLogbook,
  // add operator-specific adapters here only when the generic parser
  // demonstrably can't handle a layout in the field

];
```

```ts
// src/lib/export/registry.ts
export const outputAdapters: OutputAdapter[] = [
  csvLogten,
  csvForeflight,
  csvMccpilotlog,
  csvAafelog,
  csvGeneric,
  jsonOutput,
  // add new adapters here
];
```

Order matters only for the UI dropdown; the dispatcher picks by score.

## Versioning

Adapters live alongside the model and follow `MODEL_VERSION`. See [`MODEL.md`](MODEL.md).
