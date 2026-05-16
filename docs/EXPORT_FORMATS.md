# Export formats

Six profiles ship by default. Each is a thin column-schema declaration on top of the shared `makeCsvAdapter()` factory (`src/lib/export/csv-adapter.ts`) or, in the JSON case, a direct `OutputAdapter` implementation.

| Adapter id | Label | Default delimiter | Use for |
| --- | --- | --- | --- |
| `csv-logten` | LogTen Pro (CSV) | `,` | LogTen Pro import (verified working). Role-split schema also accepted by the "טעינת שעות לוגבוק" loader. `DATE` is `DD-MM-YYYY`; every time column (`OUT`, `In`, `Total Time`, `SIC`, `PIC`) is `HH:mm`. Block time is repeated into `PIC` or `SIC` depending on `pilotFunction`. UTF-8 BOM. |
| `csv-foreflight` | ForeFlight Logbook (CSV) | `,` | ForeFlight Logbook import. |
| `csv-mccpilotlog` | MccPilotLog (CSV) | `,` | MccPilotLog import (uses `m*` column names). |
| `csv-aafelog` | AAFelog (CSV, semicolon) | `;` | AAFelog import. PF/PM markers. |
| `csv-safelog` | Safelog (CSV) | `,` | Safelog (Dauntless) import. Best-effort header set &mdash; see note below. |
| `csv-generic` | Generic CSV (every field) | `,` | Spreadsheets / scripts. Header names == FlightLeg field names. |
| `json` | JSON (canonical FlightLeg array) | n/a | Scripts / downstream tooling. |

## Note on Safelog

Safelog (by Dauntless Software) does not publish a fixed CSV column spec. Their importer generates a per-account `.csv` template that reflects which optional fields the user has enabled in their logbook configuration; the importer is described as a flexible matcher rather than a rigid schema. The bundled `csv-safelog` profile uses the most-likely-recognised header set for the Dauntless ecosystem (Safelog desktop, SafelogWeb, Logbook Pro): PascalCase headers without spaces.

If your account's template uses different column names, the easiest path is to:

1. Log into SafelogWeb &rarr; Import/Export &rarr; CSV importer to get the template that matches your account.
2. Open **Customize columns…** in the export menu.
3. Rename the headers in our profile to match your template's headers (the column **id**s stay the same internally, so the change persists per-profile in `localStorage`).

## Customising any profile

Click **Customize columns…** in the export menu to:

- **Reorder** columns (↑ / ↓ buttons).
- **Rename** column headers inline.
- **Hide** columns via per-row checkbox.
- **Change** date format (`ISO` / `US` / `EU`), time format (`HH:mm` / decimal hours), CSV delimiter (`,` / `;` / `\t`), and whether to exclude simulator rows (default: yes).

The mapping is saved in `localStorage` keyed by adapter id. Returning users get their tuned layout back. **Export mapping…** writes the mapping as a JSON file (good for sharing or backup). **Import mapping…** reads one back. **Reset to defaults** clears the saved mapping for the active adapter.

## Round-trip fidelity

The `csv-generic` profile uses field names as headers. That is on purpose: importing a `csv-generic` export back into a spreadsheet, you can read every value the parser captured and tell at a glance which `FlightLeg` field it came from. Use it when you are debugging a parser issue or need a lossless export.

## Column maps

The full per-profile column tables are in code:

- `src/lib/export/csv-logten.ts`
- `src/lib/export/csv-foreflight.ts`
- `src/lib/export/csv-mccpilotlog.ts`
- `src/lib/export/csv-aafelog.ts`
- `src/lib/export/csv-safelog.ts`
- `src/lib/export/csv-generic.ts`
- `src/lib/export/json.ts`

These are short files (~30 lines each, mostly column declarations). Reading the source is the canonical reference.

## Why CSV CRLF

`toCsv()` (`src/lib/export/format.ts`) emits `\r\n` row separators per RFC 4180. LogTen and ForeFlight specifically prefer this over Unix `\n` &mdash; using LF can produce off-by-one row counts in some import paths.

## Adding a new profile

See [`ADDING_AN_OUTPUT_FORMAT.md`](ADDING_AN_OUTPUT_FORMAT.md).
