# Adding a new output format

A step-by-step. Faster than adding an input format &mdash; usually under 15 minutes.

## 1. Look up the target app's CSV schema

Check the logbook app's documentation or import wizard for:

- Required column header names (case-sensitive on import for some apps).
- Time format (HH:mm vs decimal hours).
- Date format (ISO vs US vs EU).
- Delimiter (comma vs semicolon).
- How the app distinguishes PIC time from SIC time, day vs night landings, instrument vs night, etc.

## 2. Declare the columns

Create `src/lib/export/csv-<id>.ts`:

```ts
import type { ColumnSpec } from './types';
import { makeCsvAdapter } from './csv-adapter';
import { formatDate, formatTime } from './format';

const columns: ColumnSpec[] = [
  { id: 'date', header: 'TheirDateColumn', project: (l, o) => formatDate(l.date, o.dateFormat) },
  { id: 'totalTime', header: 'TheirTotalColumn', project: (l, o) => formatTime(l.totalTime, o.timeFormat) },
  // …
];

export const csvMyApp = makeCsvAdapter({
  id: 'csv-my-app',
  label: 'MyApp (CSV)',
  columns,
});
```

If the app needs a non-comma default delimiter or other behavioural override, follow the pattern in `csv-aafelog.ts`:

```ts
const baseAdapter = makeCsvAdapter({ ... });
export const csvMyApp: OutputAdapter = {
  ...baseAdapter,
  format(legs, opts = {}) {
    return baseAdapter.format(legs, withDefaults({ delimiter: ';', ...opts }));
  },
};
```

If the format is not CSV (e.g. JSON, XML, proprietary binary), implement `OutputAdapter` directly &mdash; see `src/lib/export/json.ts` for an example.

## 3. Register it

`src/lib/export/registry.ts`:

```ts
import { csvMyApp } from './csv-my-app';
export const outputAdapters: OutputAdapter[] = [..., csvMyApp];
```

## 4. Add a snapshot test

`src/lib/export/csv-my-app.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { csvMyApp } from './csv-my-app';
import type { FlightLeg } from '@/types/flight';

const flight: FlightLeg = { /* fully-populated representative leg */ };
const blobText = (b: Blob) => new Response(b).text();

describe('csv-my-app', () => {
  it('uses the expected headers', async () => {
    const csv = await blobText(csvMyApp.format([flight]));
    expect(csv.split('\r\n')[0]).toContain('TheirDateColumn');
  });

  it('formats decimal hours correctly', async () => {
    const csv = await blobText(csvMyApp.format([flight], { timeFormat: 'decimal' }));
    expect(csv).toContain('1.17'); // 01:10
  });
});
```

The shared `makeCsvAdapter()` already covers RFC-4180 escaping, sim filtering, and option resolution &mdash; you don't need to retest those. Focus on profile-specific projector logic.

## 5. Document the column mapping

Add the new profile to the table in [`EXPORT_FORMATS.md`](EXPORT_FORMATS.md). One row, one line of source-link &mdash; users find it via the export menu and the rest is the source code.

## 6. PR

- Branch: `feat/export-<id>`.
- Commit messages: Conventional Commits.
- PR title: `feat(export): <App> CSV profile`.
- Reference the relevant feature issue with `Closes #N`.

## Versioning gotcha

`ColumnSpec.id` values are persisted in users' saved column mappings (`localStorage`). **Never rename a column id** &mdash; users with a saved mapping for your profile will silently lose that column on the next render. Use a new id and let the old one drop out instead.

If you need to *replace* a column with a renamed equivalent, add the new column with a new id, deprecate the old one (leave it in place but unused) for a release or two, then remove. Document the rename in `CHANGELOG.md` so users know to re-customise.
