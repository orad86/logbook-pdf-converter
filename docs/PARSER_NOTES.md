# Parser notes

The bundled parser is **source-agnostic**. It does not encode operator brand names, header strings, or column orders. **Update this file alongside any parser change.** A regression note here is the cheapest insurance against future drift.

## Glossary (pilot abbreviations)

If you don't fly for a living, the field and tag names look opaque. Here's what they mean:

| Abbreviation | Stands for | Notes |
| --- | --- | --- |
| **PIC** | Pilot in Command | The captain on a given leg. Always one PIC per leg. |
| **SIC** | Second in Command | The co-pilot when sharing controls equally; some authorities use this for the F/O. |
| **CA** | Captain | Operator shorthand; mapped to `PIC`. |
| **FO** | First Officer | Co-pilot. The default function if none is tagged. |
| **FOT** | First Officer (Training) | F/O still on line training. |
| **FOS** | First Officer (Senior) | Senior F/O grade; we record but don't treat specially. |
| **CRUISE** | Cruise relief pilot | Rest-period replacement on long-haul; not at the controls during takeoff/landing. |
| **PF** | Pilot Flying | Whoever is hands-on for this leg. Recorded as a boolean alongside the function. |
| **OUT / IN** | Block out / block in time | Wheels-chock release and arrival, in UTC. |
| **Block / Total time** | Block-to-block duration | Always at least equal to airborne time. |
| **Sim** | Simulator / synthetic training | Logged separately from real legs; exporters exclude by default. |
| **IFR / VFR** | Instrument / Visual flight rules | Recorded if the source PDF differentiates; otherwise inferred. |
| **EASA / FAA** | European / US aviation authorities | Their licence formats inform some of our profile defaults. |
| **ICAO** | 4-letter airport code | e.g. `EGLL`. The parser also accepts 3-letter IATA codes (`LHR`). |
| **Reg** | Aircraft registration | Tail number, e.g. `G-ABCD`, `N12345`. |

## Strategy

Operator PDFs disagree on column order, header text, date format, and how they mark pilot-flying or next-day arrivals. They agree on a structural fact: every flight leg row contains:

- exactly one **date**, and
- exactly two **airport codes**, and
- two **clock times** (out, in), and
- at least one **duration** (block / total).

The parser exploits that. For each row it classifies tokens by *shape* (date / time / airport / registration / pilot-flying tag / numeric / word) and extracts a `FlightLeg` from the *positions* of those shape-matched tokens. There are no hard-coded column numbers, no header magic strings.

## Token shape recognisers

`src/lib/parsers/generic-logbook.ts` ships these:

| Shape | Recogniser | Example |
| --- | --- | --- |
| Date (4-digit year) | `DDMMMYYYY`, `DD-MM-YYYY`, `DD/MM/YYYY`, `YYYY-MM-DD` | `05OCT2025`, `2026-01-05` |
| Date (2-digit year) | `DD/MM/YY`, `DD-MM-YY` | `14/10/25` (sim row) |
| Time | `HH:mm` or `H:mm` | `06:55`, `5:29` |
| Airport | 3 or 4 uppercase letters | `LLAA`, `JFK` |
| Registration | `<X>-<Y>` with letters/digits | `XX-AAA`, `N12345-X` |
| Aircraft type | 2&ndash;4 uppercase alphanumerics with **both** a letter and a digit | `B738`, `C650`, `74F`, `A20N` |
| Pilot-flying tag | `<FUNC>` (literal angle brackets) | `<FO>`, `<PIC>` |
| Plain function tag | `PIC \| SIC \| FO \| FOT \| FOS \| CRUISE \| CA` | `FO` |
| Next-day marker | literal `+` after the in-time | `02:22 +` |

Adding a new shape is one constant + one branch in `extractRow()`.

## Field assignment rules

Per row:

1. **Date** = first date-shaped token.
2. **From / To** = first two airport-shaped tokens after the date.
3. **OUT** = first time-shaped token at index `< toIdx`.
4. **IN** = first time-shaped token at index `> toIdx`.
5. **Block / total** = first time-shaped token after IN that differs from IN. If the row repeats IN's value (some sources duplicate the time column for "in" and "block"), we walk past it. If no time follows IN at all, we synthesise from `IN - OUT` (handles overnight rolls).
6. **Next-day arrival** = literal `+` after IN, OR inferred when `IN < OUT` minutes-of-day.
7. **Aircraft type** = the row's type-shaped token (see the recogniser table). Exactly one candidate means the type is *identified* and no warning is raised. Two or more means the row is genuinely ambiguous: the one immediately preceding the registration wins, and the warning names every candidate. Zero candidates falls back to the token preceding the registration, then the token after IN &mdash; both of which warn, because there they really are guesses.

   The mixed letter-and-digit requirement is what makes the shape decidable against the tokens it sits among: airports and role tags are all letters, landings and distances are all digits, registrations and flight numbers carry `-` or `/`. The cost is that all-letter ICAO designators (`CONC`, `GLID`) are indistinguishable from an airport code and fall through to the warning fallbacks.

   This rule replaced a positional one that scanned only between the date and the OUT time &mdash; a span that is empty in the common `date FROM out TO in TYPE REG` layout, so every row warned even when the extraction was perfect. See "When you fix a parser bug" below: a warning is only information if a correct parse is silent.
8. **Registration** = first registration-shaped token.
9. **Pilot flying** = `true` iff a `<FUNC>` (angle-bracketed) token exists in the row. Otherwise unset.
10. **Pilot function** = the `FUNC` from the angle-bracketed tag, or the first plain function tag, or the default `'FO'`.
11. **Day / night landings** = first two integer tokens after IN.
12. **PIC** = up to two surname-shaped tokens after the registration.

## Sim / synthetic-training rows

A row qualifies as a sim row when:

- the date uses an abbreviated 2-digit year (operators reserve compact dates for these rows), AND
- the row has no airport pair, AND
- the row has at least one time-shaped token (the duration).

Output: `isSimulator: true`, `from/to: 'SIM'`, `aircraftReg: 'SIM'`, `pilotFunction: 'OTHER'`. The 2-digit-year gate is what cleanly separates sim rows from report header lines (which always carry full 4-digit-year dates).

## Tolerance

- Rows that don't satisfy "1 date + 2 airports + 2 times + 1 duration" are skipped silently (they are headers, footers, table-row continuations, or unrelated text).
- Rows that satisfy the structural minimum but produce a half-built leg push a warning and are skipped. The parser never throws.

## When you fix a parser bug

1. Add a representative line to `tests/fixtures/sample-rows.ts` (use the existing layout sections or add a new one).
2. Add an assertion to `generic-logbook.test.ts` covering the bug case.
3. Document the new heuristic in this file.
4. The PR description should describe the source-PDF row that motivated the fix without quoting it verbatim &mdash; sanitise pilot/crew names and registrations before pasting any sample.

## Limits

The structural approach handles tabular logbooks well. It does not handle:

- Free-form prose logs (column-less narrative entries).
- Multi-row legs where data is spread across visual rows. v0.2 expects one leg per row.
- PDFs whose text layer is missing entirely (scanned-image-only PDFs need OCR; out of scope).
- Equal-time same-day flights where IN equals OUT exactly. \`inferNextDayFromTimes\` returns `false` in that case (treats as same-day). Acceptable for a logbook, but a flight that genuinely begins and ends at the same minute on different days would mis-classify. The explicit `+` marker in the source PDF, when present, takes precedence and avoids the issue.
- Ferry / positioning legs >24h. The duration synthesis in `extractTimes` clamps to a single calendar-day roll; the rare 25-hour flight would be reported as \~1h block. Pilots flying these regularly should set the block field manually post-import.

If a real-world PDF doesn't parse, the right next step is usually a new shape recogniser in \`classify.ts\` or a small tweak to a field-assignment rule in \`extract.ts\` &mdash; not a forked parser. The debug pane (\`?debug=1\`) gives you the raw bucketed rows + per-row classification to pin down the missing shape.
