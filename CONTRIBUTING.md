# Contributing

Thanks for considering a contribution. This project is deliberately small and opinionated &mdash; please read this first.

## Getting started

```bash
git clone https://github.com/<you>/logbook-pdf-converter.git
cd logbook-pdf-converter
npm ci
npm run dev                                   # http://localhost:3000
npm run typecheck && npm run lint && npm test # what CI runs
```

Node 20 or newer. Try the app with the synthetic `design/sample-logbook.pdf`. Fork the repo and open PRs from your fork. For UI changes, add or refresh screenshots with `npm run screenshots:readme`.

By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). Report vulnerabilities privately per [SECURITY.md](SECURITY.md), never in a public issue.

## Workflow

1. **Open an issue** describing what you want to change. For new operator PDF formats, use the `parser_request` template and attach a redacted sample.
2. **Branch off `main`**: `feat/short-name` or `fix/short-name`.
3. **One logical change per PR.** No stacked PRs &mdash; if your work depends on another open PR, wait for it to merge.
4. **Conventional Commits** in commit messages: `feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`.
5. **CI must pass** (typecheck, lint, test). Squash-merge.

## Adding a new input format (operator PDF)

See [`docs/ADDING_AN_INPUT_FORMAT.md`](docs/ADDING_AN_INPUT_FORMAT.md). Required:

- Implement an `InputAdapter` in `src/lib/parsers/<id>.ts`.
- Register it in `src/lib/parsers/registry.ts`.
- Add a fixture-backed test (`<id>.test.ts`).
- Add per-format quirks to `docs/PARSER_NOTES.md`.

## Adding a new export profile (logbook app CSV)

See [`docs/ADDING_AN_OUTPUT_FORMAT.md`](docs/ADDING_AN_OUTPUT_FORMAT.md). Required:

- Declare `ColumnSpec[]` in `src/lib/export/csv-<id>.ts`.
- Register it in `src/lib/export/registry.ts`.
- Add a round-trip test (snapshot of generated CSV).
- Document the column mapping in `docs/EXPORT_FORMATS.md`.

## Fixture privacy

Real-pilot PDFs contain names, license numbers, crew names. **Never commit them.** The gitignored `tests/fixtures/private/` is for local-only PDFs. Commit only redacted extracted-text JSON and redacted golden `FlightLeg` snapshots. See `docs/TESTING.md`.

## Code style

- Strict TypeScript. No `any` without a comment justifying it.
- No emojis in source or docs.
- No new dependencies without a specific reason.
- Server-side code is not allowed &mdash; the app is fully client-side.

## Privacy when reporting

Never attach a real logbook PDF, or paste real pilot or crew names, licence numbers or routes, in an issue or PR. Redact first, or use the synthetic sample. The in-app "Copy diagnostics" blob is safe to paste: it contains no PDF content or filename.

## Licensing

By submitting a contribution you agree it is licensed under the project's [MIT License](LICENSE).
