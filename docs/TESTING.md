# Testing

## Stack

- Vitest. `npm run test` (run once), `npm run test:watch`, `npm run test:coverage`.
- TypeScript-first: `npm run typecheck` for the type contract.
- Lint: `npm run lint` (Next + `@typescript-eslint`, strict, no `any`).
- Build: `npm run build` (static export). Catches issues that type-check alone misses (unresolved imports, server-only APIs in client components).

CI runs all four (`.github/workflows/ci.yml`) on every PR.

## Fixture conventions

Test fixtures live under `tests/fixtures/`.

### Public fixtures (committed)

- `build-pdf-doc.ts` &mdash; helper that turns row strings into a synthetic `PdfDocument` so parser tests use the same code path as a real pdfjs flow.
- `sample-rows.ts` &mdash; sanitized golden row strings for the parser. Multiple layout sections (`LAYOUT_A_*`, `LAYOUT_B_*`) prove the source-agnostic parser handles distinct column orders.

Redaction rules &mdash; **mandatory** before committing:

- Pilot names &rarr; `PILOTA`, `PILOTB`, `PILOTC`, ...
- Crew member names in COM / remark fields &rarr; `COMA`, `COMB`, ...
- Licence numbers &rarr; `0000`.
- Crew codes (`Crew KOR`) &rarr; `Crew XXX`.

Real names must never appear in committed fixtures. Reviewers should reject any PR that adds plausibly-real personally-identifying strings.

### Private fixtures (gitignored)

- `tests/fixtures/private/` &mdash; drop real PDFs here for local development. The directory is gitignored. End-to-end "does this real PDF parse correctly?" verification happens locally.

### Integration tests

`src/lib/parsers/integration.test.ts` runs the production pipeline (pdfjs &rarr; bucketRows &rarr; classify &rarr; extract) against every `.pdf` in `tests/fixtures/private/` and asserts:

- the document parses without throwing,
- every page produces at least one row from `bucketRows`,
- at least one `FlightLeg` is extracted,
- every leg's `totalTime` matches `HH:mm` and `date` matches `YYYY-MM-DD`.

**With no fixtures, the suite skips cleanly.** CI is unaffected. Locally, drop redacted real PDFs in `tests/fixtures/private/` and `npm run test` exercises the full pipeline.

The test imports `pdfjs-dist/legacy/build/pdf.mjs` (Worker-less Node entry point) rather than the production browser entry. Same parsing core, no Worker setup needed in Node.

### End-to-end (Playwright)

`tests/e2e/smoke.spec.ts` runs against a Next dev server on Chromium / WebKit / Firefox. Catches the class of regression that bit us shipping v0.2 — pdfjs runtime errors that unit tests can't see because they run in Node. Three checks:

- The page loads with no uncaught console errors.
- Terms and Privacy modals open and close from the footer.
- A fixture PDF (if `tests/e2e/fixtures/mini.pdf` exists locally) drops cleanly and produces either a preview table or the manual-format-picker banner. Either is proof that the JS pipeline ran without crashing.

Run with `npm run test:e2e`. The CI job is **non-blocking** (`continue-on-error: true`) — it's a regression net, not a gate. Browser binaries are installed via `npx playwright install --with-deps`.

## What we test

- **Parsers (high-risk, fixture-required).** Detect score, header/footer skip, first-row exactness, format-specific quirks (next-day arrival, pilot-flying flag, simulator rows), malformed-row tolerance.
- **Exporters.** Header presence, derived columns, time/date format options, delimiter override, RFC-4180 escape.
- **Custom mapping.** Reorder, hide, rename, forward-compat (unknown ids), full applied-CSV output, base-adapter immutability, persistence round-trip, corrupt-JSON recovery.
- **Format detection.** Pick correct adapter per fixture, no-confidence fallback, sorted scores.
- **Pure helpers.** `bucketRows`, `formatDate`, `formatTime`, `csvEscape`, `toCsv`.

## What we don't test (yet)

- The pdfjs runtime path. The bridge between `extractText()` and pdfjs is exercised manually (drop a real PDF in dev). Adding a fixture-PDF integration test is tracked as a future enhancement &mdash; the value is highest after the first parser regression that purely-text fixtures miss.
- React component rendering. The components are thin glue over the tested library code. We rely on type-checking, lint, and the static-export build to catch component-level bugs. If a component grows non-trivial logic, add a JSDOM-based test alongside it.

## Adding a parser test

Always alongside the parser change in the same PR. See [`ADDING_AN_INPUT_FORMAT.md`](ADDING_AN_INPUT_FORMAT.md).

## Adding an exporter test

Always alongside the exporter change. See [`ADDING_AN_OUTPUT_FORMAT.md`](ADDING_AN_OUTPUT_FORMAT.md).
