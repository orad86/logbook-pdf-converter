# Architecture

## One diagram

```
┌──────────┐   ┌──────────────────┐   ┌────────────────┐   ┌───────────────────┐   ┌──────────┐
│ PDF file │──▶│ pdf/extract-text │──▶│  PdfDocument   │──▶│   InputAdapter    │──▶│ FlightLeg│
└──────────┘   │  (pdfjs-dist)    │   │  (positioned   │   │  (parser plugin)  │   │   []     │
               └──────────────────┘   │   text items)  │   └────────▲──────────┘   └────┬─────┘
                                      └────────────────┘            │                   │
                                                                detect()                ▼
                                                            picks the best  ┌───────────────────┐
                                                              adapter       │   OutputAdapter   │
                                                                            │  (export plugin)  │
                                                                            └────────▲──────────┘
                                                                                     │
                                                                                applyMapping()
                                                                            wraps base adapter
                                                                            with user's column
                                                                            order / renames / opts
                                                                                     │
                                                                                     ▼
                                                                          ┌──────────────────┐
                                                                          │   CSV / JSON     │
                                                                          │   Blob download  │
                                                                          └──────────────────┘
```

The boxes labelled **InputAdapter** and **OutputAdapter** are registries (`src/lib/parsers/registry.ts`, `src/lib/export/registry.ts`). The bundled parser is **source-agnostic** &mdash; it extracts flight legs from any tabular PDF whose rows contain a date, two airport codes, two clock times, and a duration. Operator-specific input adapters and new logbook-app output profiles can still be added as one new file + one registry entry, but they should be a last resort once the generic parser has been ruled out.

## Why client-only

PDFs contain personal data (names, license numbers, route history). Privacy is a top-level constraint. The whole pipeline runs in the browser:

- pdfjs-dist parses the PDF in a Web Worker.
- Adapters are pure TS, no I/O.
- Downloads use a `Blob` URL.

There is no server route, no remote API, no analytics. The site builds as a fully static export (`output: 'export'`) and can be served from any CDN.

## Module layout

```
src/
  app/                    # Next.js App Router (one client-rendered page)
    layout.tsx
    page.tsx
    globals.css           # stylesheet manifest; import order is load-bearing
    support/              # static support page — Apple requires the URL
    theme/                # house design system — see docs/DESIGN.md
      tokens.css          #   port, do not edit
      tailwind-bridge.css #   port, do not edit
      logbook.css         #   the only layer that may diverge
  components/             # React components (all 'use client')
    HomePage.tsx          # layout + composition; uses useFileExtraction
    Modal.tsx             # the one scrim + panel; needs useModalA11y
    ui/                   # portable house primitives; no app imports
    brand/                # this app's mark — identity, not primitives
    home/
      useFileExtraction.ts # drop -> parse pipeline as a hook
    PdfDropzone.tsx
    ExtractionSummary.tsx
    FlightPreviewTable.tsx
    ExportMenu.tsx
    ColumnMapperModal.tsx
    ColumnMapperRow.tsx
    DisclaimerModal.tsx
  lib/
    csp.ts                # Content-Security-Policy, shared with vercel.json
    pdf/
      extract-text.ts     # only file that talks to pdfjs
    parsers/              # input side
      types.ts            # InputAdapter contract
      registry.ts         # exports inputAdapters[]
      detect.ts           # dispatcher
      generic-logbook.ts  # the source-agnostic parser
    export/               # output side
      types.ts            # OutputAdapter, ColumnSpec, ExportOptions
      format.ts           # date/time/CSV escape helpers
      csv-adapter.ts      # makeCsvAdapter() factory
      registry.ts
      csv-logten.ts
      csv-foreflight.ts
      csv-mccpilotlog.ts
      csv-aafelog.ts
      csv-generic.ts
      json.ts
      custom-mapping.ts   # applyMapping + localStorage persistence
  types/
    flight.ts             # canonical FlightLeg model
tests/fixtures/
  build-pdf-doc.ts        # synthetic PdfDocument helper for parser tests
  sample-rows.ts          # sanitized golden rows (multiple layout shapes)
  private/                # gitignored: real-pilot PDFs go here for local dev
```

## Data-flow contract

Every adapter on each side respects the same canonical model. See [`MODEL.md`](MODEL.md) for the `FlightLeg` shape and version policy.

The contract makes parsers and exporters interchangeable: any input format works with any output format, and vice versa. That's the whole point of the registry pattern.

## Why the row-text + token-shape approach

pdfjs returns a stream of positioned tokens. Three approaches:

1. **Coordinate parsing** &mdash; map column X-ranges to fields. Brittle: a single column-width shift breaks every column to its right.
2. **Per-format regex over row text** &mdash; bucket by Y, join, regex match per row. Robust to column shifts but assumes a known column order, so adding a new operator means a new parser.
3. **Token-shape classification + position-based field assignment** &mdash; bucket by Y, tokenise each row, classify each token by shape, extract `FlightLeg` from the *positions of recognised tokens* rather than from a known column order.

The bundled parser uses (3). `pdf/extract-text.ts:bucketRows` does the row recovery; `generic-logbook.ts:extractRow` does the shape classification and field assignment. See [`PARSER_NOTES.md`](PARSER_NOTES.md) for the full token-shape table and field-assignment rules.

## Why pluggable export profiles

Logbook apps overlap in concept (date / route / time / aircraft) but disagree on column names, time format, delimiter, and which fields are "first-class". A single CSV would not import into all of them. The registry lets us:

- ship five built-in profiles with sane defaults,
- let users tune any of them via the column-mapper UI without forking,
- export the user's tuned mapping as JSON for sharing,
- add new logbook apps without touching anything else.

See [`EXPORT_FORMATS.md`](EXPORT_FORMATS.md) and [`PLUGIN_API.md`](PLUGIN_API.md).
