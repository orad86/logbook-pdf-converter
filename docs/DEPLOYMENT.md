# Deployment

The project builds as a fully static Next.js export (`output: 'export'` in [`next.config.mjs`](../next.config.mjs)). Any static host works: Vercel, Netlify, GitHub Pages, S3 + CloudFront, Cloudflare Pages, plain nginx. There is no server runtime, no API route, no database. The bundle includes a service worker (`/sw.js`) for offline-friendly PWA behaviour.

## Build

```bash
npm ci
npm run build              # writes ./out
```

What runs at `prebuild`:

1. `scripts/sync-version.mjs` &mdash; mirrors `package.json#version` into `src/lib/version.ts:APP_VERSION`.
2. `scripts/copy-pdf-worker.mjs` &mdash; copies `pdfjs-dist`'s worker into `public/pdf.worker.min.mjs`.
3. `scripts/generate-icons.mjs` &mdash; renders PWA icons from `public/icon.svg`.
4. `scripts/build-sw.mjs` &mdash; renders `public/sw.js` from `public/sw.template.js`, substituting the cache name with `${pkg.version}-${git rev-parse --short HEAD}`.

The cache-name substitution is the mechanism that makes redeploys actually reach installed PWA users. Skipping `prebuild` (or shipping the template directly) breaks PWA updates.

## Service worker

- Strategy: cache-first for same-origin static, network-with-cache-fallback for navigations.
- Versioned cache name keyed on `pkg.version + git SHA`.
- The SW does **not** auto-`skipWaiting`. After install, it enters the `waiting` state and the page dispatches a `logbook-sw-update` event consumed by `<UpdateToast />`. The user clicks the toast's Refresh button, the page sends `postMessage({type:'SKIP_WAITING'})`, and the new worker takes over &mdash; followed by a single page reload via the `controllerchange` listener in [`src/app/register-sw.tsx`](../src/app/register-sw.tsx).

If you deploy a hotfix and want to force-update without UI prompt, change `register-sw.tsx` to `skipWaiting()` automatically &mdash; but that risks tab-state loss for users mid-conversion.

## Manifest

`public/manifest.webmanifest` declares `display: standalone`, the icon set, and `theme_color: #0ea5e9`. After first install, a Lighthouse PWA audit should report 'Installable'.

## Recommended host: Vercel

The project's frontmatter assumes Next.js conventions. Vercel autodetects the static export and serves it from their CDN. To deploy:

```bash
vercel --prod
```

The first deploy registers the project; subsequent deploys are incremental. Domain + HTTPS are configured in the Vercel dashboard.

## Cache headers

For non-Vercel hosts, recommended response headers:

- `/sw.js`: `Cache-Control: no-cache, no-store, must-revalidate` (the SW must be re-fetched every load; Browser SW caching is opportunistic and a stale SW prevents updates from rolling out).
- `/_next/static/*`: long-lived (`max-age=31536000, immutable`); these have content-hashed filenames.
- `/icon.svg`, `/icons/*`, `/manifest.webmanifest`: medium (`max-age=86400`); they change on logo edits.
- `/`: short or no-cache (`max-age=300`); the index is the entry point.

Vercel sets sane defaults for most of these; double-check `/sw.js` specifically.

## Observability

This is a strictly client-side app and has no telemetry hooks. The maintainer's only signal that something broke is a user report. To make those reports actionable:

1. Direct users to add `?debug=1` to the URL.
2. The debug pane (see [`PARSER_NOTES.md`](PARSER_NOTES.md)) prints raw bucketed rows + per-row classification + parse warnings.
3. The user can paste that text into a `parser_request` issue without sharing the source PDF.

## Rollback

For Vercel: `vercel promote <previous-deployment-url>` from the dashboard. Other hosts: redeploy a tagged previous build (`git checkout vX.Y.Z && npm ci && npm run build && upload out/`).

After rollback, the SW versioning mechanism takes care of pushing the older cache name to existing installs &mdash; no manual cache-bust needed.
