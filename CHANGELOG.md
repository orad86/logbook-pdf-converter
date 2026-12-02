# Changelog

All notable changes to this project will be documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Documentation

- `CLAUDE.md` (local agent guidance) is no longer tracked and is gitignored; references now point to `CONTRIBUTING.md`.
- **Open-source readiness.** New README with screenshots (regenerate via `npm run screenshots:readme`), `SECURITY.md` with threat model and private reporting, `CODE_OF_CONDUCT.md`, `CODEOWNERS`, issue-template contact links, and an expanded `CONTRIBUTING.md`. Removed a link to a private repository from `docs/DESIGN.md`. Refs #104.
- Removed an `AGENTS.md` that `next build` generated and #103 committed by accident; it is now gitignored.

### Security

- **Production dependencies now audit clean.** `next` 16.2.6 to 16.5.0 (critical middleware/proxy bypass and App Router DoS advisories), `pdfjs-dist` 5.7 to 6.5 (arbitrary JavaScript execution when opening a malicious PDF), plus patched `postcss`, `nanoid`, `source-map-js`. `npm audit --omit=dev` reports 0 vulnerabilities. Refs #102.
- **pdfjs runs with `isEvalSupported: false`.** Defence in depth for the same class of issue: untrusted PDFs are this app's only input, so font programs are never compiled with `new Function`.

### Fixed (tests)

- **CI e2e job pinned to `ubuntu-24.04`.** `ubuntu-latest` moved to 26.04, which Playwright cannot install browsers on.
- **The e2e "drops a fixture PDF" test never ran.** It looked for a fixture path that did not exist and skipped silently on every run. It now uploads the committed synthetic `design/sample-logbook.pdf` and asserts the preview table renders, which also exercises the real pdfjs worker in a browser.

- **CSV exports could carry spreadsheet formulas.** `csvEscape()` implemented RFC 4180 quoting correctly, but RFC 4180 governs how a cell is *parsed*, not what Excel / Sheets / Numbers do with one beginning `=`, `+`, `-` or `@`. Two untrusted inputs reached cells unmodified: values projected from the PDF (`pic`, `aircraftReg`, `aircraftType`), and column headers, including those from an imported mapping JSON. Cells with a formula lead are now prefixed with a single quote at escape time, which covers every adapter because they all funnel through `toCsv()`. Closes #100.
- **Content-Security-Policy.** "Your PDFs never leave your browser" was guaranteed by code review and one Playwright spec; `connect-src 'self'` now makes the browser enforce it. Served as a response header via `vercel.json` for the hosted build and as a `<meta>` for the Capacitor bundle, both generated from `src/lib/csp.ts`.
- **The diagnostics blob no longer contains the PDF filename.** Operator reports are usually named after the pilot, and "Copy diagnostics" builds a payload the support page tells users to paste into a public GitHub issue. Filenames are reduced to their extension before they reach the log.

### Fixed

- **Dropping several PDFs converted only the first.** The file input carries `multiple` and the handler took `files[0]`, discarding the rest with no message — a pilot converting a stack of monthly reports got one month and no reason to doubt the export was complete. All files are now parsed and concatenated, and warnings are qualified by filename across a batch.
- **Simulator rows stored a duration in a clock-time field.** `outUtc`/`inUtc` held `'00:00'` and the session length, so every exporter formatted a duration as a time of day. Both are now empty for sim rows; `totalTime` carries the duration, as it always did.
- **A parser exception in the manual-format path replaced the whole page.** `onPickAdapter` runs only after auto-detect has already failed — the least confident path in the app — and lacked the try/catch its sibling had. It now shows the same inline error.
- **Saving a column mapping could destroy the session.** `localStorage.setItem` throws on quota exhaustion and in some privacy modes; unguarded, that escaped a React event handler into the ErrorBoundary and discarded the parsed legs. Writes are now guarded and the export bar says when a mapping will not be remembered.
- **Modal focus could jump mid-interaction.** The focus effect depended on the `onClose` function identity, so any parent re-render tore it down — restoring focus behind the dialog, then pulling it back to the first control.
- **Oversized input froze the tab.** Files above 25 MB or 200 pages are now refused with a message that says what to do instead.
- Parse warnings are located by `page N, row M` rather than a document-wide row index.
- Row extraction is memoised per document, so `detect()` and `parse()` no longer each bucket and sort every page.


- **Aircraft type is now identified, not guessed.** The extractor's primary path only scanned tokens between the date and the OUT time &mdash; a span that is empty in the common airline layout (`date FROM out TO in TYPE REG ...`), so every row fell through to the "token preceding the registration" fallback and raised a warning. A correct parse of a 15-leg report reported 15 warnings, which trained the reader to ignore the count. The type is now recognised by its own token shape (2&ndash;4 uppercase alphanumerics carrying both a letter and a digit), which is decidable against the airports, role tags, landings and registrations it sits among. Rows carrying more than one type-shaped token are still genuinely ambiguous and still warn &mdash; now naming the candidates. Closes #98.
- **LogTen Pro (CSV): aircraft-type column header spelling.** The header read `Airfraft Type`; a source comment claimed the misspelling was required verbatim by LogTen's importer. It now reads `Aircraft Type`. If aircraft types stop importing while other columns land, this header is the first thing to suspect &mdash; LogTen matches on header text and fails silently.
- **iOS Capacitor: Download CSV/JSON button was unresponsive.** WKWebView ignores `anchor[download]` and silently drops navigations to `blob:` URLs, so the export flow was a no-op in the native shell. `ExportMenu` now detects the Capacitor runtime and hands the file to the iOS share sheet via `navigator.share({ files })`, which exposes *Save to Files*, AirDrop, Mail, etc. Mobile-browser and desktop paths are unchanged. Closes #87.

### Model (MODEL_VERSION 0.1.0 &rarr; 0.2.0)

- **New optional field**: `FlightLeg.sic?: string` &mdash; second-pilot name as printed. Parsers may leave it unset.

### Export

- **LogTen Pro (CSV)** &mdash; profile now produces the role-split schema verified to import into LogTen Pro (and the "טעינת שעות לוגבוק" loader): `DATE, Aircraft Type, Aircraft Id, #Flight, OUT, FROM, TO, In, Total Time, Day Ldg, PIC/P1 Crew, SIC/P2 Crew, SIC, PIC`. Date is `DD-MM-YYYY`, all times are `HH:mm`, UTF-8 BOM. `SIC/P2 Crew` is populated from `leg.sic`.
- **Generic CSV** &mdash; gains a `sic` column so round-trips preserve the second-pilot name.
- Standalone "Pilot logbook hours (CSV)" profile removed (its schema replaced LogTen's).

## [0.2.0] - 2026-05-03

Production-hardening release driven by a senior code review (3 critical, 5 major, 7 medium findings). Every finding addressed.

### Security & supply chain

- **Stack upgraded to current majors**: Next 14&rarr;16, React 18&rarr;19, pdfjs-dist 4&rarr;5, ESLint 8&rarr;9 (flat config), Vitest 2&rarr;4, Tailwind 3&rarr;4, `@types/node` 20&rarr;22.
- `npm audit --omit=dev --audit-level=high` now exits 0 (was 5 high vulns in `next 14.2.x` and `pdfjs-dist 4.7.x`).
- Dependabot wired up (weekly grouped npm + monthly github-actions PRs).
- CI gains a non-blocking `audit` job, concurrency cancellation on push, coverage thresholds (80 / 75 / 80 / 80).

### Service worker (PWA correctness)

- **Versioned cache name**. `public/sw.template.js` + `scripts/build-sw.mjs` substitute the cache name with `${pkg.version}-${git-sha}` at every prebuild. Closes a critical bug where installed PWA users would never receive deploys.
- **New-version toast**. The SW no longer auto-`skipWaiting`; the page detects the waiting worker, shows a toast, and only the user's accept triggers `SKIP_WAITING` + reload.

### Parser

- **`extractRow()` decomposed** into three pure modules: `classify.ts` (token shape recognisers + classifier), `extract.ts` (per-field extractors, one function per field), `generic-logbook.ts` (~30-line orchestrator). 50 new unit tests cover the shape predicates, every extractor, and previous regressions.
- **Aircraft-type fallback chain** now emits explicit `ParseWarning`s instead of guessing silently.
- **Registration regex loosened** to admit N-numbered registrations (`N1234-AB`).
- **`bucketRows`** uses running mean Y for row anchoring &mdash; mixed-height visual rows (superscript + baseline) stay together instead of splitting.
- **Role-tag dedup**. `src/lib/parsers/role-tags.ts` is the single source of truth; the regex and the switch consume it.
- **Integration tests** against real PDFs in `tests/fixtures/private/` (gitignored). Skip cleanly when no fixture is present.

### UI

- **Mapping state lifted** from `ColumnMapperModal` into `ExportMenu`. Saves now reflect immediately in the next download; cancel-without-save discards the draft cleanly.
- **Inline error banner** replaces `alert()` in the modal's import flow.
- **Keyboard-accessible dropzone**: `<button>` semantics, focus ring, `aria-label`, `aria-busy`. Tab + Enter opens the picker.
- **Modal a11y**: `useModalA11y` hook adds focus trap, Escape-to-close, focus restoration on unmount. Applied to `ColumnMapperModal` and `DisclaimerModal`. Both gain `role='dialog'`, `aria-modal='true'`, `aria-labelledby`.
- **Debug pane** (`?debug=1`): collapsible pane after extraction shows raw rows, classification, warnings, and pretty-printed legs. Pure local; no upload.
- **`<img>` &rarr; `<Image>`** for the logo.

### Export

- **Mapping JSON validator**. `validateMapping()` in `custom-mapping.ts` structurally checks any unknown value, dropping unknown keys and invalid options silently. Used by both `loadMapping()` and the modal's import flow.
- **Landings empty-vs-zero unified** across all named profiles via shared `formatLandings` / `formatDistance` helpers; `undefined` &rarr; empty string, `0` stays `0`.
- **`Reset to defaults` parents**. The modal asks the parent to swap in defaults via `onResetToDefaults` &mdash; localStorage cleanup happens at the right level.

### Testing

- **@testing-library/react component tests** for `ExportMenu`, `ColumnMapperModal`, `FlightPreviewTable`. 19 new component tests on top of the existing library tests.
- Library tests stay in Node env; component tests opt into jsdom via per-file pragma.
- 172 tests passing total (up from 87 in v0.1.0).

### Tooling

- `next-env.d.ts` properly gitignored.
- `scripts/sync-version.mjs` keeps `APP_VERSION` lock-step with `package.json#version`.
- `package.json#description` aligned with the shipped six profiles + JSON.

### Docs

- `docs/DEPLOYMENT.md` &mdash; new. Static-host options, SW versioning details, cache-header recommendations, rollback story.
- `docs/PARSER_NOTES.md` &mdash; **Limits** section added: equal-time edges, >24h legs.
- `docs/TESTING.md` &mdash; integration-test convention.

## [0.1.0] - 2026-05-03

Initial release. Source-agnostic logbook parser; six built-in CSV profiles + JSON; full UI; installable PWA. See git tag `v0.1.0` for the full feature list.
