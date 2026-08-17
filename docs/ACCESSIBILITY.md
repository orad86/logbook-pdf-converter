# Accessibility

This app targets **WCAG 2.1 Level AA** conformance. The same standard governs Apple's App Store accessibility nutrition label and the EU EAA (European Accessibility Act).

## Automated coverage

- `tests/e2e/a11y.spec.ts` runs [axe-core](https://github.com/dequelabs/axe-core) against the home page and every modal dialog on every Playwright project (Chromium, WebKit, Firefox, iPhone 14, iPad Pro 11). Any **critical** or **serious** WCAG 2.1 A/AA violation fails CI.
- Component-level a11y is covered by Testing Library queries (`getByRole`, `getByLabelText`) — passing those queries implicitly enforces accessible names.

To run locally:

```bash
npm run test:e2e -- a11y.spec.ts
```

## Keyboard map

| Action | Keys |
| --- | --- |
| Open file picker | `Tab` to the dropzone, then `Space` or `Enter` |
| Drop a PDF | Drag from OS file manager onto the dropzone (or use the file picker) |
| Toggle every flight checkbox | `Tab` to the master checkbox, then `Space` |
| Toggle one flight checkbox | `Tab` to row, then `Space` |
| Open Terms / Privacy | `Tab` to the footer button, then `Space` |
| Open Support | `Tab` to the footer link, then `Enter` |
| Close any modal | `Esc`, or `Tab` to the close button + `Space` |
| Move column up / down (mapper) | `Tab` to the arrow button, then `Space` |

All modals trap focus while open and restore focus to the trigger element on close — see [`src/components/useModalA11y.ts`](../src/components/useModalA11y.ts).

## Screen reader expectations

- Every interactive element exposes a name via `aria-label`, visible text, or a `<label>` association.
- Dialogs use `role="dialog"` + `aria-modal="true"` + `aria-labelledby` pointing at the dialog title.
- Errors render under `role="alert"` so screen readers announce them automatically.
- Decorative graphics (the mark in the header wordmark, the icons inside labelled controls) are inline SVG carrying `aria-hidden`, so they're skipped. Icon-only controls get their name from `aria-label` on the button, not from the glyph.

## Colour and contrast

The palette is the shared house design system — warm paper (`#f5f1e7`) with navy ink (`#14243b`) and an aviation-orange accent (`#c1521f`). See [`docs/DESIGN.md`](DESIGN.md) for the full token table and the layering contract.

All foreground/background pairs in the production UI clear the WCAG AA ratio of 4.5:1 for normal text, and `tests/e2e/a11y.spec.ts` is what proves it rather than a claim in this file.

One pairing needs care and is the most likely way to regress this: **`--ink-3` measures 4.9:1 against `--paper`, but only ~4.4:1 against `--paper-sunk`** — under the floor. On sunk surfaces (table headers, wells, code) use `--ink-2` instead.

The light theme is the only theme; we do not honour `prefers-color-scheme: dark`. One theme is what the contrast budget can be held to reliably, and it is the one the rest of the product family uses.

## Motion and animation

- The only automatic animations are the modal scrim fade and the parse spinner, both pure CSS.
- `prefers-reduced-motion: reduce` is honoured **centrally**, in `src/app/theme/tailwind-bridge.css`: it zeroes the duration tokens and hard-stops every animation and transition. Components do not guard their own motion, so this cannot be forgotten at a call site.
- Surfaces that carry text never animate opacity — partial opacity is partial contrast. See the note in [`docs/DESIGN.md`](DESIGN.md#never-animate-opacity-on-a-surface-that-carries-text).

## Reporting accessibility issues

File a GitHub issue at https://github.com/orad86/logbook-pdf-converter/issues with the label `accessibility`. Include the assistive technology, OS / browser version, and which interaction broke down. Real-pilot PDFs are not required and must be redacted if shared.
