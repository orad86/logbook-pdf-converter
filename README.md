<div align="center">

# Logbook PDF Converter

**Turn the flight-hours PDF your operator sends you into a CSV your logbook app can import.**

[![CI](https://github.com/orad86/logbook-pdf-converter/actions/workflows/ci.yml/badge.svg)](https://github.com/orad86/logbook-pdf-converter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D20-brightgreen)
![Client-side only](https://img.shields.io/badge/privacy-100%25%20client--side-orange)

[**Live app**](https://logbook-pdf-converter.vercel.app) &middot; [Docs](docs/) &middot; [Report a bug](https://github.com/orad86/logbook-pdf-converter/issues/new/choose) &middot; [Contributing](CONTRIBUTING.md)

<img src="docs/images/02-preview-table.png" alt="Parsed flight legs in an editable preview table, with totals for flights, block time, period and detected format" width="860">

</div>

## Why

Airline and charter operators hand pilots their hours as PDF reports. Logbook apps want CSV. Retyping hundreds of legs is slow and error-prone, and uploading a PDF full of names, routes and times to a random converter website is a poor trade.

This tool does the conversion **entirely in your browser**. The PDF is never uploaded, there is no backend, no analytics and no account. The privacy claim is enforced rather than promised: a strict Content-Security-Policy (`connect-src 'self'`) and a Playwright test that fails the build if any request leaves the origin.

## Features

- **Source-agnostic parser.** No per-operator templates. It recognises tokens by shape (date, clock time, airport code, registration, duration) and assigns fields by position, so new layouts usually work without code changes.
- **Editable preview.** Review every parsed leg, untick rows, fix values and read the parser's warnings before you export.
- **Seven export profiles:** LogTen Pro, ForeFlight, MccPilotLog, AAFelog, Safelog, a generic CSV with every field, and JSON.
- **Custom column mapping.** Reorder, rename or hide columns; change date/time formats and the delimiter. Save mappings and share them as JSON.
- **Batch input.** Drop several PDFs at once.
- **Safe exports.** Cells that a spreadsheet could read as formulas are neutralised.
- **Installable and offline.** PWA, plus a Capacitor iOS wrapper ([docs/IOS.md](docs/IOS.md)).
- **Accessible.** Automated axe checks on every PR ([docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md)).

## Screenshots

| Drop a PDF | Choose a profile and download |
| :---: | :---: |
| <img src="docs/images/01-dropzone.png" alt="Empty dropzone" width="420"> | <img src="docs/images/03-export-menu.png" alt="Export bar with profile picker and download button" width="420"> |
| **Customise columns** | **Privacy, up front** |
| <img src="docs/images/04-column-mapper.png" alt="Column mapper dialog" width="420"> | <img src="docs/images/05-privacy.png" alt="Privacy notice dialog" width="420"> |

All screenshots use the synthetic [sample PDF](design/sample-logbook.pdf). Regenerate them with `npm run screenshots:readme`.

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

Column details are in [docs/EXPORT_FORMATS.md](docs/EXPORT_FORMATS.md). Check an import with a few legs before loading a full career into your logbook app, and keep a backup of the logbook first.

## Quick start

```bash
git clone https://github.com/orad86/logbook-pdf-converter.git
cd logbook-pdf-converter
npm ci
npm run dev          # http://localhost:3000
```

Try it with [`design/sample-logbook.pdf`](design/sample-logbook.pdf).

| Command | What it does |
| --- | --- |
| `npm run typecheck` | TypeScript, strict |
| `npm run lint` | ESLint (no `any`) |
| `npm test` | Vitest unit and component tests |
| `npm run test:e2e` | Playwright: smoke, accessibility, privacy-no-network |
| `npm run build` | Static export to `./out` |

Requires Node 20 or newer. Deployment options are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md); the output is plain static files, so any static host works.

## How it works

```
PDF ──► InputAdapter ──► FlightLeg[] (canonical) ──► OutputAdapter ──► CSV / JSON
        parsers/registry.ts                          export/registry.ts
```

pdf.js extracts positioned text in a Web Worker, the parser turns rows into a canonical `FlightLeg`, and an output adapter serialises it. Both registries are additive: a new format is one file plus a one-line import.

| Read this | When |
| --- | --- |
| [ARCHITECTURE](docs/ARCHITECTURE.md), [CODE_TOUR](docs/CODE_TOUR.md) | Getting oriented |
| [PARSER_NOTES](docs/PARSER_NOTES.md) | Before touching the parser |
| [MODEL](docs/MODEL.md) | The canonical `FlightLeg` |
| [PLUGIN_API](docs/PLUGIN_API.md) | `InputAdapter` / `OutputAdapter` contracts |
| [ADDING_AN_INPUT_FORMAT](docs/ADDING_AN_INPUT_FORMAT.md), [ADDING_AN_OUTPUT_FORMAT](docs/ADDING_AN_OUTPUT_FORMAT.md) | Adding a format |
| [TESTING](docs/TESTING.md) | Fixtures, redaction rules, CI |
| [DESIGN](docs/DESIGN.md) | Design system and tokens |

## Privacy and security

- PDFs and parsed flights live in memory for the life of the tab. Only column mappings and the disclaimer flag are stored locally. See [PRIVACY.md](PRIVACY.md).
- Found a vulnerability? Please follow [SECURITY.md](SECURITY.md) rather than opening a public issue.
- **Never attach a real logbook PDF to an issue.** Redact names first; see the [parser request template](.github/ISSUE_TEMPLATE/parser_request.md).

## Contributing

New operator layouts, export profiles and bug reports are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Parser changes need a fixture-backed test in the same PR.

## Disclaimer

This is a convenience tool, not an official or certified record. You remain responsible for the accuracy of your logbook. See [TERMS.md](TERMS.md). The project is not affiliated with any logbook vendor named above; product names are trademarks of their owners and are used only to describe compatibility.

## License

[MIT](LICENSE) &copy; Orad Eldar
