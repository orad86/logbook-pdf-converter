# Agent notes &mdash; logbook-pdf-converter

Concise guidance for agents editing this repo. Full design lives in `docs/`.

## Architecture in one diagram

```
PDF ──► InputAdapter ──► FlightLeg[] (canonical) ──► OutputAdapter ──► CSV/JSON
        registry.ts                                  registry.ts
```

The canonical model is `src/types/flight.ts` (`FlightLeg`). Both registries are pure additions &mdash; new adapters never modify existing files beyond a one-line import in their registry.

## High-risk files (parser changes need a test in the same PR)

- `src/lib/parsers/generic-logbook.ts` &mdash; the source-agnostic parser
- `src/lib/parsers/detect.ts`
- `src/lib/pdf/extract-text.ts`

The parser is **source-agnostic**: token-shape recognisers + position-based field assignment, no encoded operator branding or column order. Every recogniser tweak / new shape / field-assignment rule change needs a fixture-backed assertion in `generic-logbook.test.ts`. We only ship sanitized golden fixtures; raw real-pilot PDFs live under the gitignored `tests/fixtures/private/`.

## Workflow

- **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
- **One PR per feature.** No stacking. If B depends on A, A merges first.
- **Squash-merge** to `main`. Each PR ends as one commit.
- **CI required:** typecheck + lint + test on every PR.
- **No deps without a specific reason.** This app is deliberately small: `next`, `react`, `pdfjs-dist`, dev toolchain only.

## Design system

The UI runs on the shared house design system ported from `skytutor-agent`. Three layers, load order is load-bearing:

```
src/app/theme/tokens.css          house tokens      DO NOT EDIT (port)
src/app/theme/tailwind-bridge.css @theme inline     DO NOT EDIT (port)
src/app/theme/logbook.css         app identity      the only file that may diverge
```

The first two are copies of the upstream house layer &mdash; keep them copies, or re-syncing becomes a merge. `logbook.css` may override `--accent*` and `--type-*` and nothing else.

- Reach for a token, never a hex value or a `slate-*` / `sky-*` class.
- Reach for a primitive in `src/components/ui/` before hand-rolling a control. That directory may not import application code, `next/*`, or literal hex &mdash; `boundary.test.ts` enforces it.
- `--ink-3` clears AA on `--paper` but **not** on `--paper-sunk`; use `--ink-2` there.
- Never animate opacity on a surface carrying text.

Full detail, including the porting contract and the contrast gotcha, in `docs/DESIGN.md`.

## House rules

- Strict TS. `@typescript-eslint/no-explicit-any: error`. If you need `any`, write a comment explaining why.
- No emojis in source or docs unless explicitly asked.
- All work is client-side. Do not introduce server routes or external network calls &mdash; the privacy claim ("PDFs never leave your browser") must stay accurate.
- Parser changes must update `docs/PARSER_NOTES.md` alongside the code.
- Adding a `FlightLeg` field requires bumping `MODEL_VERSION` and updating `docs/MODEL.md`.
