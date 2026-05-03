# Export formats

Six profiles ship by default. Each is a thin column-schema declaration on top of the shared `makeCsvAdapter()` factory (`src/lib/export/csv-adapter.ts`) or, in the JSON case, a direct `OutputAdapter` implementation.

| Adapter id | Label | Default delimiter | Use for |
| --- | --- | --- | --- |
| `csv-logten` | LogTen Pro (CSV) | `,` | LogTen Pro import. Most popular target. |
| `csv-foreflight` | ForeFlight Logbook (CSV) | `,` | ForeFlight Logbook import. |
| `csv-mccpilotlog` | MccPilotLog (CSV) | `,` | MccPilotLog import (uses `m*` column names). |
| `csv-aafelog` | AAFelog (CSV, semicolon) | `;` | AAFelog import. PF/PM markers. |
| `csv-generic` | Generic CSV (every field) | `,` | Spreadsheets / scripts. Header names == FlightLeg field names. |
| `json` | JSON (canonical FlightLeg array) | n/a | Scripts / downstream tooling. |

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
- `src/lib/export/csv-generic.ts`
- `src/lib/export/json.ts`

These are short files (~30 lines each, mostly column declarations). Reading the source is the canonical reference.

## Why CSV CRLF

`toCsv()` (`src/lib/export/format.ts`) emits `\r\n` row separators per RFC 4180. LogTen and ForeFlight specifically prefer this over Unix `\n` &mdash; using LF can produce off-by-one row counts in some import paths.

## Adding a new profile

See [`ADDING_AN_OUTPUT_FORMAT.md`](ADDING_AN_OUTPUT_FORMAT.md).
