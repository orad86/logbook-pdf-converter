# Logbook PDF Converter

Convert pilot flight-hour PDFs (operator reports, crew-member rosters, monthly hour summaries) into CSV/JSON for logbook apps such as **LogTen Pro**, **ForeFlight**, **MccPilotLog**, and **AAFelog**.

> **Privacy:** PDFs are parsed entirely in your browser. Nothing is uploaded.

## How it works

A single source-agnostic parser handles any tabular logbook PDF. It does not encode operator brand names, header strings, or column orders &mdash; it classifies tokens by *shape* (date / time / airport / registration / pilot-flying tag / numeric) and extracts a `FlightLeg` from the *positions* of those shape-matched tokens. New layouts work without code changes as long as each leg row contains a date, two airport codes, two clock times, and a duration.

See:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) &mdash; how the pieces fit
- [`docs/PARSER_NOTES.md`](docs/PARSER_NOTES.md) &mdash; token shapes + field assignment rules (read before changing the parser)
- [`docs/PLUGIN_API.md`](docs/PLUGIN_API.md) &mdash; `InputAdapter` / `OutputAdapter` contracts
- [`docs/MODEL.md`](docs/MODEL.md) &mdash; the canonical `FlightLeg`
- [`docs/EXPORT_FORMATS.md`](docs/EXPORT_FORMATS.md) &mdash; built-in profiles + custom mapping UI
- [`docs/ADDING_AN_INPUT_FORMAT.md`](docs/ADDING_AN_INPUT_FORMAT.md) / [`docs/ADDING_AN_OUTPUT_FORMAT.md`](docs/ADDING_AN_OUTPUT_FORMAT.md) &mdash; contributor walkthroughs
- [`docs/TESTING.md`](docs/TESTING.md) &mdash; fixtures + redaction + CI
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) &mdash; static-host options, SW cache versioning, rollback
- [`docs/IOS.md`](docs/IOS.md) &mdash; Capacitor iOS wrapper setup + App Store submission notes

## Supported export formats

| Logbook app | Adapter id |
| --- | --- |
| LogTen Pro | `csv-logten` |
| ForeFlight Logbook | `csv-foreflight` |
| MccPilotLog | `csv-mccpilotlog` |
| AAFelog | `csv-aafelog` |
| Safelog (Dauntless) | `csv-safelog` |
| Generic CSV (every field) | `csv-generic` |
| JSON | `json` |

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
