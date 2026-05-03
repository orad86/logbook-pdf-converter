# Changelog

All notable changes to this project will be documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-05-03

### Added

- Next.js 14 + Tailwind + Vitest scaffold; static-export build; CI workflow.
- `pdfjs-dist` client-side text extraction (`bucketRows` for row reconstruction).
- Canonical `FlightLeg` model and `MODEL_VERSION` constant.
- `InputAdapter` contract + registry + format-detection dispatcher.
- Source-agnostic parser (`generic-logbook`): token-shape classification + position-based field assignment, handles any tabular logbook layout with date + 2 airports + 2 times + duration per leg.
- `OutputAdapter` contract + shared CSV serializer (RFC 4180, CRLF) + registry.
- Export profiles: LogTen Pro, ForeFlight Logbook, MccPilotLog, AAFelog, Generic CSV, JSON.
- Custom column-mapping engine: reorder, rename, hide; date/time/delimiter/sim options; localStorage persistence; JSON export/import of saved mappings.
- UI: dropzone, extraction summary with warnings, editable preview table, export menu, column-mapper modal, first-run disclaimer modal, manual format-picker fallback.
- Documentation: `ARCHITECTURE`, `PLUGIN_API`, `MODEL`, `PARSER_NOTES`, `EXPORT_FORMATS`, `ADDING_AN_INPUT_FORMAT`, `ADDING_AN_OUTPUT_FORMAT`, `TESTING`.

### Notes

- 72 tests (parsers, exporters, mapping, format helpers, detection).
- Privacy: PDFs are parsed entirely client-side; nothing is uploaded.
- `tests/fixtures/private/` is gitignored for real-pilot PDFs used in local dev.
