# Design system

The UI runs on the shared house design system &mdash; "sectional chart / daylight editorial" &mdash; ported from [`skytutor-agent`](https://github.com/orad86/skytutor-agent). The visual reference is a printed aeronautical chart: warm paper stock, navy ink, hairline neatlines, and aviation orange reserved for whatever is active or needs attention.

Within that, this app's specific reading is **the logbook spread**. It converts a PDF into logbook rows, so the interface looks like the artifact it produces: the preview table is ruled like a logbook page, the empty dropzone is a blank page, and the extraction summary is the totals block at the foot of one.

## Three layers

Order is load-bearing. [`src/app/globals.css`](../src/app/globals.css) imports them in exactly this order:

| File | Role | May I edit it? |
| --- | --- | --- |
| [`src/app/theme/tokens.css`](../src/app/theme/tokens.css) | Raw `:root` custom properties. No `@theme`, no `@apply`, no Tailwind syntax at all. | **No.** Port from upstream. |
| [`src/app/theme/tailwind-bridge.css`](../src/app/theme/tailwind-bridge.css) | Maps tokens into Tailwind's namespaces via `@theme inline`, plus base layer, textures, reduced motion. | **No.** Port from upstream. |
| [`src/app/theme/logbook.css`](../src/app/theme/logbook.css) | This app's identity: `--accent*` and `--type-*`. | Yes &mdash; this is the only one. |

The first two are copies. Keep them copies: the moment they are hand-edited, re-syncing against upstream stops being a diff and becomes a merge. If a surface needs something the house does not provide, it needs it in the house layer, which means every sibling app needs it too.

Two things silently break a port:

- **`@theme inline` is mandatory, not stylistic.** Without `inline`, Tailwind snapshots the values and the app layer's accent override does nothing at all &mdash; with no error.
- **The app layer must load last.** It rebinds properties the bridge already mapped.

### The one deliberate divergence

One block is omitted from the bridge relative to upstream, noted in its header comment: the `.prose` theme, which exists for `@tailwindcss/typography`. This app renders its only long-form content through [`src/lib/render-markdown.tsx`](../src/lib/render-markdown.tsx) and does not install the plugin.

## Naming

Every token in `tokens.css` sits deliberately **outside** Tailwind v4's own theme namespaces (`--text-*`, `--font-*`, `--radius-*`, `--shadow-*`, `--leading-*`, `--tracking-*`, `--ease-*`). Hence `--fs-*`, `--type-*`, `--corner-*`, `--elev-*`, `--lh-*`, `--ls-*`, `--curve-*`. Using Tailwind's names would make the bridge self-referential (`--text-sm: var(--text-sm)`).

## The palette

Surfaces are a three-step paper stack; `raised` is lighter than the page so cards lift off it, `sunk` is darker for wells, table headers and inputs.

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#f5f1e7` | Page |
| `--paper-raised` | `#fdfbf6` | Cards, modals, table body |
| `--paper-sunk` | `#ede7d9` | Table headers, code, wells |
| `--paper-overlay` | `#14243b52` | Modal scrim |
| `--ink` | `#14243b` | Headings, primary text (14.0:1) |
| `--ink-2` | `#3d5169` | Body text (8.1:1) |
| `--ink-3` | `#5b6b7d` | Captions **on `--paper` only** (4.9:1) |
| `--rule` / `--rule-strong` | `#dcd3c0` / `#c4b9a1` | Hairlines, neatlines |
| `--accent` / `-text` / `-strong` | `#c1521f` / `#a8461a` / `#b0491a` | Marks / typographic / button fill |
| `--nav` | `#14666b` | Links (5.9:1) |
| `--ok` / `--warn` / `--danger` | `#2f7a4f` / `#8f5e10` / `#b3352c` | Status |

Status colours follow one recipe: `bg-{tone}-wash text-{tone} border-{tone}/30`.

### `--ink-3` does not survive on `--paper-sunk`

The 4.9:1 figure for `--ink-3` is measured against `--paper`. Against `--paper-sunk` the same colour lands at **~4.4:1**, under the 4.5:1 AA floor for normal text &mdash; and `.plate-label` renders at 11px, which is normal text, not large.

Upstream uses `bg-paper-sunk text-ink-3` for table headers and gets away with it because it has no automated contrast gate. This repo fails CI on any serious axe violation across five browser projects, so:

> **On a sunk surface, use `--ink-2` (~6.6:1), not `--ink-3`.**

This applies to the flight table's header row and the `neutral` badge tone. `.plate-label` itself is unchanged and is fine wherever it sits on page background.

## Typography

Three faces, loaded with `next/font` in [`src/app/layout.tsx`](../src/app/layout.tsx) and self-hosted, so no request ever leaves the origin &mdash; [`tests/e2e/privacy-no-network.spec.ts`](../tests/e2e/privacy-no-network.spec.ts) enforces that.

| Role | Face | Applied to |
| --- | --- | --- |
| `font-display` | Fraunces | `h1`&ndash;`h4` automatically, via the bridge's base layer |
| `font-sans` | Assistant | Body, the default |
| `font-mono` | Chivo Mono | **Every numeral** &mdash; dates, times, block totals, version, table headers, `.plate-label` |

Upstream also loads Frank Ruhl Libre for Hebrew coverage behind Fraunces. This app is English-only and omits it.

Fonts are loaded in the host app and never inside `src/components/ui` &mdash; primitives reach them only through `--type-*`. That indirection is what keeps the primitives liftable, and it is enforced.

## Signature treatments

Defined in the bridge, used sparingly:

- **`.contour`** &mdash; topographic paper texture, applied once, on `<body>`. 3% ink on a 320px tile. If you can consciously see stripes, it is too strong.
- **`.neatline`** &mdash; the double chart frame (hairline / paper gutter / hairline). Exposed as `<Card plate>`. Used on exactly two surfaces here: the dropzone and the 404. Reserve it for hero and empty states or it stops reading as special.
- **`.plate-label`** &mdash; chart annotation caption: mono, 11px, `0.1em` tracking, uppercase. The most-repeated gesture in the system. Paired with a `font-mono ... tabular-nums` figure, it is the house's strongest visual tell.
- **`.isogonic`** &mdash; dashed magnetic-variation divider. Available, currently unused.

## Motion

Tokens: `--dur-fast` 120ms, `--dur-base` 200ms, `--dur-slow` 400ms; `--curve-out` `cubic-bezier(0.16, 1, 0.3, 1)`.

Reduced motion is neutralised **centrally** in the bridge &mdash; it zeroes the duration tokens and hard-stops all animation under `prefers-reduced-motion: reduce`. Components therefore reference the motion tokens unconditionally and must not guard their own animations.

### Never animate opacity on a surface that carries text

Learned the hard way, and the reason [`src/components/Modal.tsx`](../src/components/Modal.tsx) renders its scrim as a *sibling* of the panel rather than its parent.

Opacity on an ancestor composites its children. With `animate-fade` on the modal wrapper, dialog text spent the full 200ms at partial opacity; axe samples as soon as the dialog is visible, measured `--ink-2` on `--paper-sunk` at ~82% opacity as **4.08:1**, and failed the AA gate on iPhone 14. The same pair fully opaque passes comfortably.

So: scrims may fade, panels appear at full contrast immediately.

## Components

[`src/components/ui/`](../src/components/ui/) holds the ported primitives &mdash; `Button`/`IconButton`, `Card`, `Badge`, `Field`/`Input`/`Select`/`Checkbox`, `Spinner`/`Skeleton`/`EmptyState`, and the inline SVG icon set.

Upstream builds these on `clsx` + `tailwind-merge` + `lucide-react`. This app ships none of them &mdash; see the no-dependencies rule in [`CLAUDE.md`](../CLAUDE.md). Instead:

- [`cn.ts`](../src/components/ui/cn.ts) is the clsx half only. What that costs is `tailwind-merge`'s conflict resolution, so **pass `className` for layout, not to re-colour a primitive**; a variant that needs different colours gets a variant prop. The file documents the trade.
- Icons are inline SVG inheriting `currentColor`.

[`boundary.test.ts`](../src/components/ui/boundary.test.ts) enforces the portability contract: no imports beyond `react` and siblings, no `next/*`, no literal hex colours. It runs in `npm test`.

`Modal` lives in `src/components/`, not `ui/`, because it depends on `useModalA11y` &mdash; application code, which `ui/` may not import.

## Adding to the UI

1. Reach for a token. If you are typing a hex value or a `slate-*` / `sky-*` class, stop.
2. Reach for a primitive before hand-rolling a control.
3. Numerals get `font-mono ... tabular-nums`. Every time &mdash; a total that reflows as it changes is the thing this system most wants to avoid.
4. Check contrast on sunk surfaces (see above), then let axe confirm it: `npm run test:e2e -- a11y.spec.ts`.
5. Accessible names are pinned by tests. See [`docs/ACCESSIBILITY.md`](ACCESSIBILITY.md).

## Re-syncing with upstream

```bash
diff ~/projects/skytutor-agent/app/theme/tokens.css src/app/theme/tokens.css
diff ~/projects/skytutor-agent/app/theme/tailwind-bridge.css src/app/theme/tailwind-bridge.css
```

The first should be empty. The second should show only the header comment and the two documented omissions. Anything else is drift &mdash; decide whether it belongs in the house layer, and if so, push it upstream rather than keeping it here.

## The app icon is not themed

[`public/icon.svg`](../public/icon.svg) &mdash; cyan `#0ea5e9` on slate `#0f172a` &mdash; is a fixed-palette brand asset for the App Store and home screen, deliberately left alone. It reads on any home-screen wallpaper and re-skinning it would churn a submitted asset.

The in-app mark is separate: [`src/components/brand/Logo.tsx`](../src/components/brand/Logo.tsx), drawn entirely from theme tokens so it re-colours with the theme and needs no second asset. It lives in `brand/` rather than `ui/` because it is this app's identity, not a reusable primitive.
