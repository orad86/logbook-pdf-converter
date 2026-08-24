# Changelog

All notable changes to this project will be documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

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
