# Logbook PDF Converter

Convert pilot flight-hour PDFs (operator reports, e.g. Challenge Group, ELO crew reports) into CSV/JSON for logbook apps such as **LogTen Pro**, **ForeFlight**, **MccPilotLog**, and **AAFelog**.

> **Privacy:** PDFs are parsed entirely in your browser. Nothing is uploaded.

## Status

Early development. Tracking work via GitHub issues #1&ndash;#18 on this repo. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (coming) and [`docs/PLUGIN_API.md`](docs/PLUGIN_API.md) (coming) for the design.

## Supported input formats

| Operator / report | Adapter id | Aircraft | Status |
| --- | --- | --- | --- |
| Challenge Group pilot logbook | `challenge-b744` | B744 | planned (PR #3) |
| ELO &mdash; Flights by Crew Member | `elo-c650` | C650 | planned (PR #4) |

Additional formats are added by registering a new `InputAdapter` &mdash; see [`docs/ADDING_AN_INPUT_FORMAT.md`](docs/ADDING_AN_INPUT_FORMAT.md) (coming).

## Supported export formats

| Logbook app | Adapter id | Status |
| --- | --- | --- |
| LogTen Pro | `csv-logten` | planned (PR #7) |
| ForeFlight Logbook | `csv-foreflight` | planned (PR #8) |
| MccPilotLog | `csv-mccpilotlog` | planned (PR #9) |
| AAFelog | `csv-aafelog` | planned (PR #10) |
| Generic CSV (every field) | `csv-generic` | planned (PR #11) |
| JSON | `json` | planned (PR #11) |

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
