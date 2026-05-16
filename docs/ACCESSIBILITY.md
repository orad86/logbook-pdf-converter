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
| Close any modal | `Esc`, or `Tab` to the close button + `Space` |
| Move column up / down (mapper) | `Tab` to the arrow button, then `Space` |

All modals trap focus while open and restore focus to the trigger element on close — see [`src/components/useModalA11y.ts`](../src/components/useModalA11y.ts).

## Screen reader expectations

- Every interactive element exposes a name via `aria-label`, visible text, or a `<label>` association.
- Dialogs use `role="dialog"` + `aria-modal="true"` + `aria-labelledby` pointing at the dialog title.
- Errors render under `role="alert"` so screen readers announce them automatically.
- Decorative graphics (the logo in the header) use `alt=""` so they're skipped.

## Colour and contrast

The palette pairs cyan accents (`#0ea5e9`) with slate text (`#e2e8f0` and lighter) on near-black backgrounds (`#0f172a`). All foreground/background pairs in the production UI clear the WCAG AA contrast ratio of 4.5:1 for normal text. The dark theme is the only theme; we do not honour `prefers-color-scheme: light` because the legibility budget is tighter than a single theme can satisfy reliably.

## Motion and animation

- No automatic animations beyond the modal fade-in (built into CSS, no JS).
- We honour the user's `prefers-reduced-motion` via Tailwind's `motion-reduce:` utilities where animations exist.

## Reporting accessibility issues

File a GitHub issue at https://github.com/orad86/logbook-pdf-converter/issues with the label `accessibility`. Include the assistive technology, OS / browser version, and which interaction broke down. Real-pilot PDFs are not required and must be redacted if shared.
