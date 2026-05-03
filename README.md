# Logbook PDF Converter

Convert pilot flight-hour PDFs (operator reports, e.g. Challenge Group, ELO crew reports) into CSV/JSON for logbook apps such as **LogTen Pro**, **ForeFlight**, **MccPilotLog**, and **AAFelog**.

> **Privacy:** PDFs are parsed entirely in your browser. Nothing is uploaded.

## Status

v0.1 feature-complete: both reference PDF formats parse, six export profiles ship, customisable column layout per profile, full UI. See:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) &mdash; how the pieces fit
- [`docs/PLUGIN_API.md`](docs/PLUGIN_API.md) &mdash; `InputAdapter` / `OutputAdapter` contracts
- [`docs/MODEL.md`](docs/MODEL.md) &mdash; the canonical `FlightLeg`
- [`docs/PARSER_NOTES.md`](docs/PARSER_NOTES.md) &mdash; per-format quirks (read before changing a parser)
- [`docs/EXPORT_FORMATS.md`](docs/EXPORT_FORMATS.md) &mdash; built-in profiles + custom mapping UI
- [`docs/ADDING_AN_INPUT_FORMAT.md`](docs/ADDING_AN_INPUT_FORMAT.md) / [`docs/ADDING_AN_OUTPUT_FORMAT.md`](docs/ADDING_AN_OUTPUT_FORMAT.md) &mdash; contributor walkthroughs
- [`docs/TESTING.md`](docs/TESTING.md) &mdash; fixtures + redaction + CI

## Supported input formats

| Operator / report | Adapter id | Aircraft | Status |
| --- | --- | --- | --- |
| Challenge Group pilot logbook | `challenge-b744` | B744 | shipped |
| ELO &mdash; Flights by Crew Member | `elo-c650` | C650 | shipped |

Additional formats are added by registering a new `InputAdapter` &mdash; see [`docs/ADDING_AN_INPUT_FORMAT.md`](docs/ADDING_AN_INPUT_FORMAT.md).

## Supported export formats

| Logbook app | Adapter id | Status |
| --- | --- | --- |
| LogTen Pro | `csv-logten` | shipped |
| ForeFlight Logbook | `csv-foreflight` | shipped |
| MccPilotLog | `csv-mccpilotlog` | shipped |
| AAFelog | `csv-aafelog` | shipped |
| Generic CSV (every field) | `csv-generic` | shipped |
| JSON | `json` | shipped |

Any column layout can be customised at export time (reorder, rename, hide columns; change time/date format and CSV delimiter). Custom mappings are saved per-profile in `localStorage` and can be exported as JSON to share.

## Develop

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm run lint
npm run test
npm run build        # static export to ./out
```

Requires Node 20.

## License

MIT &copy; Orad Eldar
