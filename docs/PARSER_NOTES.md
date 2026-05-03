# Parser notes

Per-format quirks and the why behind specific decisions. **Update this file alongside any parser change.** A regression note here is the cheapest insurance against future parser drift.

## Universal: row-text approach

Both parsers operate on row text built by `bucketRows()` (`src/lib/pdf/extract-text.ts`). pdfjs returns a stream of positioned tokens; bucketing by Y (with a 2-point tolerance) and sorting by X reconstructs visual rows. Each row is then joined with single spaces and matched by an anchored regex.

Why not coordinate parsing? A column-width shift in a future PDF release would break every column to the right of it. Row-text + regex tolerates small typesetting differences.

## Challenge Group B744 (`challenge-b744.ts`)

Source: an operator-issued "PILOT LOGBOOK" PDF.

Layout fingerprint:

- Page header: `Challenge Group`, `Challenge Accepted`, `PILOT LOGBOOK`.
- Date format: `DDMMMYYYY` (e.g. `05OCT2025`). All-caps three-letter month abbreviation.
- Aircraft type column carries the operator's marker: `74F` (B744 freighter).
- Registrations are `4X-IC*`.
- **Next-day arrival marker:** the arrival time has a trailing ` +` (`02:22 +`).
- **Multi-pilot time** (`Multi-Pilot Time` column) is the block time field this parser uses for `totalTime`. Operator semantics &mdash; the column is the canonical "block hours" for this airline.
- **Sim training rows** have a different date format: `DD/MM/YY`, followed by `B744` and a single time (e.g. `14/10/25 B744 4:00`). They are emitted as `FlightLeg` with `isSimulator: true`, `from/to: 'SIM'`, and `aircraftReg: 'SIM'`.
- The grand-total footer (`subtotal / 74F`, `GRAND TOTAL`) is filtered by the date prefilter: rows that don't start with a `DDMMMYYYY` token aren't even regex-matched.

Pitfalls:

- The PIC name regex `[A-Z][A-Z\s,.\-]+?` rejects underscores. Don't use `CREW_A`-style placeholders in fixtures &mdash; mirror real `LASTNAME, FIRSTNAME` formatting.
- The remarks column wraps onto subsequent visual rows in the source. Those wrap-rows fail the date prefilter and drop out, which is the correct behaviour for our output (we don't try to capture trailing remarks; they're already captured on the same data row via the role tag in parens).
- Role tags in the remarks (`(FOT)`, `(CKR)`, `(CA)`) are noise from the *other* crew members, not the licence holder. The optional `(?<func>...)` capture is best-effort. The default fallback is `'FO'` &mdash; this is the only function the licence holder ever flies in this format.

## ELO C650 (`elo-c650.ts`)

Source: a per-leg-row crew-member report.

Layout fingerprint:

- Page header: `Flights by Crew Member`, `ELO - <NAME>`.
- Date format: `DD-MM-YYYY` (e.g. `05-01-2026`).
- Aircraft type: `C650` (Citation).
- Registrations are `4X-C*`.
- Airports are ICAO (4-letter), not IATA.
- **Pilot-flying marker:** `<FO>` (with literal angle brackets) means the pilot was the pilot flying. Plain `FO` means pilot monitoring.
- **No explicit next-day marker.** Inferred from `on < off` minutes-of-day.

Pitfalls:

- The footer `Position marked between < and > designates pilot flying` and `Powered by TCPDF` lines look harmless but contain text that can confuse a hand-written regex; the date prefilter drops them.
- The grand-total row (`153:15153:15 00:00 …`) starts with a time-like token, not a date, so the prefilter drops it.
- ELO emits `00:00` for "zero hours" in night/IFR columns. The parser converts these to `undefined` so generated CSVs don't have meaningless `00:00` entries everywhere &mdash; clean output for the receiving logbook app.
- Distance is in nautical miles when present, blank when not. The parser stores it as `distanceNm` only when present.

## When you fix a parser bug

1. Add a representative row to the fixture file (`tests/fixtures/<adapter>-rows.ts`). Redact crew names &mdash; the placeholder convention is `PILOTA` / `PILOTB` / `COMA` etc.
2. Add an assertion to the parser test that the bug case now passes.
3. Document the quirk in this file under the right section.
4. The PR description should reference the source-PDF page/row that motivated the fix (without including the PDF itself; redact and describe).
