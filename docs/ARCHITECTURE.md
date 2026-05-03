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

The boxes labelled **InputAdapter** and **OutputAdapter** are registries (`src/lib/parsers/registry.ts`, `src/lib/export/registry.ts`). Adding a new operator PDF or a new logbook-app CSV is one new file plus one entry in the registry; no other file changes.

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
    globals.css
  components/             # React components (all 'use client')
    HomePage.tsx          # orchestrator: drop -> parse -> preview -> export
    PdfDropzone.tsx
    ExtractionSummary.tsx
    FlightPreviewTable.tsx
    ExportMenu.tsx
    ColumnMapperModal.tsx
    DisclaimerModal.tsx
  lib/
    pdf/
      extract-text.ts     # only file that talks to pdfjs
    parsers/              # input side
      types.ts            # InputAdapter contract
      registry.ts         # exports inputAdapters[]
      detect.ts           # dispatcher
      challenge-b744.ts
      elo-c650.ts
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
  challenge-b744-rows.ts  # redacted golden rows
  elo-c650-rows.ts
  private/                # gitignored: real-pilot PDFs go here for local dev
```

## Data-flow contract

Every adapter on each side respects the same canonical model. See [`MODEL.md`](MODEL.md) for the `FlightLeg` shape and version policy.

The contract makes parsers and exporters interchangeable: any input format works with any output format, and vice versa. That's the whole point of the registry pattern.

## Why the row-text approach in parsers

pdfjs returns a stream of positioned tokens. Two approaches:

1. **Coordinate parsing** &mdash; map column X-ranges to fields. Brittle: a single column-width shift breaks every column to its right.
2. **Bucket by Y, join, regex** &mdash; recover row text and run a regex per row. Robust to column shifts.

The parsers go with (2). `pdf/extract-text.ts:bucketRows` does the row recovery; each adapter regex is anchored to row start so unrelated lines (logos, page headers, totals) drop out.

## Why pluggable export profiles

Logbook apps overlap in concept (date / route / time / aircraft) but disagree on column names, time format, delimiter, and which fields are "first-class". A single CSV would not import into all of them. The registry lets us:

- ship five built-in profiles with sane defaults,
- let users tune any of them via the column-mapper UI without forking,
- export the user's tuned mapping as JSON for sharing,
- add new logbook apps without touching anything else.

See [`EXPORT_FORMATS.md`](EXPORT_FORMATS.md) and [`PLUGIN_API.md`](PLUGIN_API.md).
