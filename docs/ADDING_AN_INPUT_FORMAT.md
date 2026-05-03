# Adding a new input format

**First, try the generic parser.** It is source-agnostic and handles any tabular logbook PDF whose rows contain a date, two airport codes, two clock times, and a duration. If a real-world PDF doesn't parse correctly under `generic-logbook`, the right next step is usually a new shape recogniser or a small tweak to a field-assignment rule in `src/lib/parsers/generic-logbook.ts` &mdash; not a forked parser.

Add a dedicated `InputAdapter` only when:

- The source layout doesn't fit the structural assumptions (e.g. multi-row legs, free-form prose entries), AND
- The change needed to make the generic parser handle it would weaken accuracy on other layouts.

If you've decided a dedicated adapter is warranted, the steps below apply.

A step-by-step. Should take ~30 minutes for an operator format with a clean tabular layout.

## 1. Get a redacted sample

Drop the real PDF into the gitignored `tests/fixtures/private/` for local development. **Do not commit it.** When you eventually file a `parser_request` issue, attach a redacted version (names, license numbers, crew names obfuscated).

## 2. Inspect the row text

Run `npm run dev`, drop the PDF, and watch the browser console (uncomment the `console.log(rowsAsText(doc))` at the top of an existing parser if you need it). This shows you exactly what your parser will see.

Pick out:

- A handful of unique header strings for `detect()` (e.g. operator name, report title).
- The date format, route columns, time columns, aircraft fields.
- Any per-row flags (next-day arrival, pilot-flying, simulator).
- Footers / totals to skip.

## 3. Write the adapter

Create `src/lib/parsers/<id>.ts`:

```ts
import { bucketRows, type PdfDocument } from '@/lib/pdf/extract-text';
import type { FlightLeg, ParseWarning } from '@/types/flight';
import type { InputAdapter } from './types';

const FLIGHT_ROW = /^.../;  // your regex

export const myAdapter: InputAdapter = {
  id: 'my-operator-type',
  label: 'My Operator — Type Code report',

  detect(doc) {
    const t = doc.fullText;
    let s = 0;
    if (t.includes('My Operator')) s += 0.45;
    if (t.includes('Specific Header String')) s += 0.45;
    return Math.min(1, s);
  },

  parse(doc) {
    const legs: FlightLeg[] = [];
    const warnings: ParseWarning[] = [];
    for (const [i, line] of rowsAsText(doc).entries()) {
      const m = FLIGHT_ROW.exec(line);
      if (!m?.groups) continue;
      // build FlightLeg, push to legs
      // never throw — push warnings on bad input
    }
    return { legs, warnings };
  },
};
```

Conventions:

- **Date prefilter.** Test for the date pattern *before* running the full regex; it cheaply drops headers, footers, and wrap-around lines.
- **Anchored regex.** Use `^...$` so partial matches don't smuggle in noise.
- **Never throw.** Push a warning and continue.
- **`isSimulator: true`** for sim / synthetic training rows. The UI defaults to excluding these from the export but shows them in the preview so the user can opt them in.

## 4. Register it

`src/lib/parsers/registry.ts`:

```ts
import { myAdapter } from './my-operator-type';

export const inputAdapters: InputAdapter[] = [..., myAdapter];
```

## 5. Add a fixture-backed test

Create `tests/fixtures/<id>-rows.ts` with redacted golden row strings (names &rarr; `PILOTA`, etc.). Then `src/lib/parsers/<id>.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { myAdapter } from './my-operator-type';
import { buildPdfDoc } from '../../../tests/fixtures/build-pdf-doc';
import { MY_HEADER_LINES, MY_FLIGHT_LINES } from '../../../tests/fixtures/my-operator-type-rows';

describe('myAdapter', () => {
  it('detects its own format', () => {
    const doc = buildPdfDoc([[...MY_HEADER_LINES, ...MY_FLIGHT_LINES]]);
    expect(myAdapter.detect(doc)).toBeGreaterThan(0.7);
  });

  it('extracts every fixture row', () => {
    const doc = buildPdfDoc([[...MY_HEADER_LINES, ...MY_FLIGHT_LINES]]);
    const { legs } = myAdapter.parse(doc);
    expect(legs).toHaveLength(MY_FLIGHT_LINES.length);
  });

  // … one assertion per parser quirk you discovered in step 2
});
```

## 6. Document the quirks

Add a section to [`PARSER_NOTES.md`](PARSER_NOTES.md) describing the layout fingerprint and any pitfalls. **This file prevents future regressions.**

## 7. PR

- Branch: `feat/parser-<id>`.
- Commit messages: Conventional Commits.
- PR title: `feat(parsers): <Operator> <type> parser`.
- PR body: link the fixture, summarise the quirks, list "How to verify" with the test command.
- Reference the relevant `parser_request` issue with `Closes #N`.

## Common pitfalls

- **Underscore in fixture names.** Real names have commas and spaces, not underscores. Mirror the actual format in fixtures or the regex won't match.
- **Wrap-around lines.** Don't try to capture remarks that span multiple visual rows in v1. Get the structured fields working first, then add wrap-handling in a follow-up.
- **Ambiguous date formats.** If the operator uses an ambiguous format (`02/03/2026` &mdash; US or EU?), look for a known-unambiguous row first to pin down the convention.
