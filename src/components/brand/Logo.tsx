/**
 * The app's mark and wordmark lockup.
 *
 * Lives in components/brand rather than components/ui because it is this
 * app's identity, not a reusable primitive — a sibling app adopting the house
 * layer gets the tokens and the components, not this mark. Same split as
 * skytutor-agent's CompassRose.
 *
 * Drawn entirely from theme tokens, so it re-colours with the theme and needs
 * no separate light/dark asset. This is deliberately NOT the same artwork as
 * public/icon.svg: that file is the App Store / home-screen icon and is a
 * fixed-palette brand asset. This is the in-app mark.
 *
 * The subject is the conversion itself — a ruled logbook page with a flight
 * track lifting off the last written row.
 */

export function LogbookMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden
      className={className}
    >
      {/* Page */}
      <rect
        x="6.5"
        y="6.5"
        width="51"
        height="51"
        rx="4"
        fill="var(--paper-raised)"
        stroke="var(--rule-strong)"
      />
      {/* Binding margin */}
      <path d="M17 7v50" stroke="var(--rule)" />

      {/* Ruled rows. The last one is accent — the row being written. */}
      <g stroke="var(--rule-strong)" strokeLinecap="round">
        <path d="M22 19h30" />
        <path d="M22 27h30" />
        <path d="M22 35h18" />
      </g>

      {/* Flight track lifting off the page, and the aircraft at its head.
          Dashed to match the plotted-course convention on a chart. */}
      <path
        d="M22 47c9 0 15-4 21-12"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="1 4.5"
      />
      <path
        d="M46.5 30.5l6.5-6.5"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M48.5 25.5l4.5-1.5-1.5 4.5"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Mark + name + tagline. `compact` drops the tagline.
 *
 * The house lockup pattern: display serif for the name, mono uppercase
 * letterspaced for the tagline underneath.
 *
 * `titleAs` exists because the home page needs this name to be the document's
 * <h1> — it is the page's real heading, and both the smoke spec and the axe
 * run depend on it exposing role="heading". Anywhere the lockup is decoration
 * rather than the heading, leave it as the default span.
 */
export function Wordmark({
  compact = false,
  titleAs: Title = 'span',
}: {
  compact?: boolean;
  titleAs?: 'h1' | 'span';
}) {
  return (
    <span className="inline-flex items-center gap-3">
      <LogbookMark size={compact ? 26 : 38} className="shrink-0" />
      <span className="leading-none">
        <Title className="block font-display text-lg font-semibold tracking-tight text-ink">
          Logbook PDF Converter
        </Title>
        {compact ? null : (
          <span className="mt-1.5 block font-mono text-2xs uppercase tracking-caps text-ink-2">
            Flight hours to CSV
          </span>
        )}
      </span>
    </span>
  );
}
