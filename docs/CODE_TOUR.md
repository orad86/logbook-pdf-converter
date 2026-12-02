# Code tour

A 5-minute walk through the source tree for new contributors. Read this once; the file paths below stay stable.

## Start here

| You want to… | Open this file |
| --- | --- |
| Understand the high-level pipeline | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) |
| See the canonical flight model | [`src/types/flight.ts`](../src/types/flight.ts) |
| Run the app | `npm run dev` (then http://localhost:3000) |
| Run all tests | `npm test` (unit) and `npm run test:e2e` (Playwright) |

## Where the code lives

```
src/
  app/            Next.js App Router — one client-rendered page.
                  page.tsx is a thin shell; the real UI lives in HomePage.
    support/      Static support page. Apple's review requires a reachable
                  Support URL; the footer links to it.
    theme/        The house design system. tokens.css and
                  tailwind-bridge.css are ports — don't edit them.
                  See docs/DESIGN.md.
  components/     React components, all 'use client'. See "Component tree".
    ui/           Portable house primitives (Button, Card, Field, …).
                  May not import app code — boundary.test.ts enforces it.
    brand/        This app's mark and wordmark. Identity, not primitives.
    home/         The drop → parse pipeline hook.
  lib/
    pdf/          Talks to pdfjs-dist. Only file that touches that library.
    parsers/      Input side: PDF → FlightLeg[].
    export/       Output side: FlightLeg[] → CSV/JSON Blob.
    csp.ts        The Content-Security-Policy, shared by vercel.json and
                  the Capacitor <meta>. connect-src is the privacy promise.
  types/
    flight.ts     Canonical FlightLeg model. Don't add fields without
                  bumping MODEL_VERSION (see docs/MODEL.md).
```

## Component tree

```
page.tsx
  └─ HomePage.tsx                    layout + composition only
       ├─ brand/Logo (Wordmark)      mark + name, drawn from theme tokens
       ├─ DisclaimerModal            one-time legal acknowledgement
       ├─ UpdateToast                shown when a new SW is waiting
       ├─ ErrorBoundary
       │    ├─ PdfDropzone           drag/drop + tap-to-pick
       │    ├─ ExtractionSummary     stat tiles + parse warnings
       │    ├─ FlightPreviewTable    per-row include checkboxes
       │    ├─ ExportMenu            profile picker + download
       │    │    └─ ColumnMapperModal
       │    │         └─ ColumnMapperRow
       │    ├─ DebugPane             only with ?debug=1
       │    └─ LegalModal            Terms / Privacy reader
       └─ Footer
```

`Modal.tsx` is the one scrim + panel implementation, used by all three
modals above. It lives in `components/` rather than `components/ui/`
because it depends on `useModalA11y`, and `ui/` may not import app code.

State and async work for the drop → parse pipeline live in [`src/components/home/useFileExtraction.ts`](../src/components/home/useFileExtraction.ts). HomePage is just composition + layout.

## The parser pipeline

```
File ▶ PdfDocument ▶ detectFormat() ▶ InputAdapter.parse() ▶ FlightLeg[]
```

| Step | File |
| --- | --- |
| PDF text extraction | [`src/lib/pdf/extract-text.ts`](../src/lib/pdf/extract-text.ts) |
| Auto-detect | [`src/lib/parsers/detect.ts`](../src/lib/parsers/detect.ts) |
| Adapter registry | [`src/lib/parsers/registry.ts`](../src/lib/parsers/registry.ts) |
| The (source-agnostic) parser | [`src/lib/parsers/generic-logbook.ts`](../src/lib/parsers/generic-logbook.ts) |
| Token shape recognisers | [`src/lib/parsers/classify.ts`](../src/lib/parsers/classify.ts) |
| Field assignment | [`src/lib/parsers/extract.ts`](../src/lib/parsers/extract.ts) |

The parser is **source-agnostic** by design — it never matches on operator names or column headers, only on token *shapes*. See [`docs/PARSER_NOTES.md`](PARSER_NOTES.md) for the rules and the abbreviation glossary.

## The export pipeline

```
FlightLeg[] + saved mapping ▶ applyMapping() ▶ OutputAdapter ▶ Blob
```

| Step | File |
| --- | --- |
| Adapter contract | [`src/lib/export/types.ts`](../src/lib/export/types.ts) |
| Adapter registry | [`src/lib/export/registry.ts`](../src/lib/export/registry.ts) |
| Built-in CSV factory | [`src/lib/export/csv-adapter.ts`](../src/lib/export/csv-adapter.ts) |
| One CSV profile per app | `src/lib/export/csv-*.ts` (LogTen, ForeFlight, …) |
| JSON profile | [`src/lib/export/json.ts`](../src/lib/export/json.ts) |
| User column tuning | [`src/lib/export/custom-mapping.ts`](../src/lib/export/custom-mapping.ts) |
| Shared formatters | [`src/lib/export/format.ts`](../src/lib/export/format.ts) |

Adding a new logbook app target = one new file + one registry entry. Step-by-step in [`docs/ADDING_AN_OUTPUT_FORMAT.md`](ADDING_AN_OUTPUT_FORMAT.md).

## Tests live next to the code they cover

```
src/lib/parsers/generic-logbook.ts
src/lib/parsers/generic-logbook.test.ts     ← unit tests, alongside
src/components/ColumnMapperModal.tsx
src/components/ColumnMapperModal.test.tsx
tests/fixtures/                              ← shared synthetic data
tests/e2e/                                   ← Playwright cross-browser
```

Parser changes must include a fixture-backed assertion in the same PR. See [`docs/TESTING.md`](TESTING.md).

## House rules at a glance

- Strict TypeScript. No `any`, no `@ts-ignore`. The lint config enforces it.
- Pure client-side. No server routes, no outbound `fetch` (except the local `/pdf-worker-version.txt`).
- Minimal dependencies: only `next`, `react`, `react-dom`, `pdfjs-dist` in production.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
- One PR per feature, squash-merged.

Full list in [`CONTRIBUTING.md`](../CONTRIBUTING.md).
