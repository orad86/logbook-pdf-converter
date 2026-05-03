# Privacy Notice

Last updated: 2026-05-03

## Short version

**Your PDFs never leave your browser.** This tool does not upload, log, or transmit your flight data anywhere.

## What we collect

Nothing. There is no analytics tracker, no error reporter, no usage telemetry. The site is a static export served as plain HTML/CSS/JS; there is no server-side request handler that could log anything.

## What stays in your browser

When you customise an export profile (rename a column, hide a column, change date / time format) the tool stores the customisation in your browser's `localStorage` under keys prefixed with `logbook-mapping/`. This is per-browser, per-device. Clearing site data removes it.

The first-run disclaimer dismissal is also stored in `localStorage` (key `logbook-disclaimer-acknowledged`). The service worker caches the app shell for offline / fast-load behaviour; the cache is purged on every release thanks to a versioned cache name.

No flight-leg content is persisted. The PDF you drop and the rows extracted from it live only in memory for the lifetime of that browser tab.

## In-memory event log

The app keeps a small (≤200 entries) ring buffer of structured events in memory: things like "PDF dropped, file size N bytes", "parser detected format X with confidence Y", "service worker registered", "uncaught render error". The buffer lives only in your browser tab and is cleared the moment you close it. **It is never uploaded.** It exists so that, when something goes wrong, you can use the debug pane (`?debug=1`) to copy a diagnostics blob to your clipboard and paste it into a GitHub issue. Field values are restricted to small primitives by convention &mdash; no PDF content, no flight data.

## Third parties

None. The site fetches no third-party resources at runtime.

## Reporting privacy concerns

Open a GitHub issue. There is no separate channel because there is no separate data path to investigate.

## Contact

- **Developer**: Orad Eldar
- **Email**: orad@aero-logic.org
