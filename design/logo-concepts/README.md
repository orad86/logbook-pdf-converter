# Logo concepts

Four candidate marks for the App Store icon. Pick one in the PR comments; the selected SVG is then promoted to [`public/icon.svg`](../../public/icon.svg) and the icon pipeline ([`scripts/generate-icons.mjs`](../../scripts/generate-icons.mjs)) regenerates every PNG size (1024 / 512 / 192 / 180 / maskable + favicon).

All four share:
- the brief — **notebook / logbook + pen + aircraft**;
- a square viewBox (`0 0 1024 1024`) with a built-in rounded-square background so iOS' icon mask is honoured;
- the same **top-view jet silhouette** — the universal airliner-from-above outline (same shape family as the ✈️ glyph). Using one shape across the set keeps the brand coherent if we ever spin off a second mark.

| # | Name | Aesthetic | File |
| --- | --- | --- | --- |
| **1** | Bold Mark | Apple-native flat. One clean jet, cyan square, hint of ruled page along the base. Reads at 16 px. | [1-bold-mark.svg](1-bold-mark.svg) |
| **2** | Pilot Wings | Aviation badge. Spread wings flank a shield holding a notebook + pen. Aviation-industry literacy. | [2-pilot-wings.svg](2-pilot-wings.svg) |
| **3** | Boarding Pass | A boarding-pass card with passenger-info rows on one side and the jet on the stub. Modern, novel. | [3-boarding-pass.svg](3-boarding-pass.svg) |
| **4** | Page & Jet | Notebook page filling the icon; a jet ascends diagonally out of a dotted flight track. Storytelling. | [4-page-and-jet.svg](4-page-and-jet.svg) |

## How to pick

Open each SVG in any browser tab. Then evaluate at three sizes:

1. **60 × 60** (App Store search thumbnail) — does the mark still read?
2. **180 × 180** (iPhone Home Screen) — pleasant to live with daily?
3. **1024 × 1024** (App Store listing hero) — crisp at full size?

Concept **1** is the safest bet for App Store discoverability (survives the 60-px shrink best). Concept **2** has the strongest brand-equity claim for a pilot audience. Concept **3** is the most novel / memorable. Concept **4** tells the most complete story but has the most going on at small sizes.

## Promotion workflow

Comment your pick on the PR. The next commit on this branch will:

```bash
cp design/logo-concepts/<PICK>.svg public/icon.svg
npm run icons                       # regenerates every PNG size
git add public/ design/logo-concepts/README.md
git commit -m "design(logo): promote concept <PICK> to production"
```

The other three concepts stay in this folder as **design history** so the rationale isn't lost and any of them can be revived later.

## Reference palette

| Token | Hex | Tailwind | Used for |
| --- | --- | --- | --- |
| Background slate | `#0f172a` | `slate-900` | Concept 2 background |
| Deep cyan | `#082f49` | `sky-950` | Concept 3 background, accents |
| Brand cyan | `#0ea5e9` | `sky-500` | Primary accent across all concepts |
| Cyan tint | `#bae6fd` | `sky-200` | Highlights, light surfaces |
| Page white | `#f8fafc` | `slate-50` | Notebook page, jet body |
| Slate grid | `#cbd5e1` | `slate-300` | Ruled lines |
| Margin red | `#fecaca` | `red-200` | Notebook binding margin (concept 4 only) |

This is the **icon palette**, and it is deliberately independent of the UI theme. It was never the app palette in practice &mdash; `globals.css` never defined `#0ea5e9` &mdash; and since the UI moved to the shared house design system (warm paper, navy ink, aviation orange &mdash; see [`docs/DESIGN.md`](../../docs/DESIGN.md)) the two are separate on purpose:

- **`public/icon.svg`** keeps these values. It is the App Store and home-screen asset, it has to read against arbitrary wallpaper rather than against the app's own background, and it is already submitted. Changing it churns store assets for no user benefit.
- **The in-app mark** is [`src/components/brand/Logo.tsx`](../../src/components/brand/Logo.tsx), drawn from theme tokens so it re-colours with the theme.

Change one without assuming the other follows.
