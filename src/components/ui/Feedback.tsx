import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

/**
 * Sweeping-hand loader, drawn as a chronometer.
 *
 * The house layer's spinner is an ADF needle over a compass rose, which is
 * skytutor-agent's subject matter. This app's subject matter is block time —
 * every row it produces is an out/in pair and a duration — so the equivalent
 * mark here is a stopwatch: a static ring with quarter ticks and one accent
 * hand on the shared `sweep` keyframe. Reads as instrumentation rather than
 * as a generic spinner, and stays legible at 20px.
 */
export function Spinner({
  size = 20,
  label = 'Loading',
  className,
}: {
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <span role="status" aria-label={label} className={cn('inline-block', className)}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="12" r="9" stroke="var(--rule-strong)" strokeWidth="1.5" />
        {/* Quarter ticks — the chronometer bezel reduced to four marks. */}
        <g stroke="var(--rule-strong)" strokeWidth="1.5" strokeLinecap="round">
          <path d="M12 3v2" />
          <path d="M21 12h-2" />
          <path d="M12 21v-2" />
          <path d="M3 12h2" />
        </g>
        <g style={{ transformOrigin: '12px 12px', animation: 'sweep 1.4s linear infinite' }}>
          <path d="M12 12L12 5" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
        </g>
        <circle cx="12" cy="12" r="1.25" fill="var(--ink-2)" />
      </svg>
    </span>
  );
}

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /** Convenience for stacking N identical bars, e.g. placeholder rows. */
  lines?: number;
}

export function Skeleton({ lines = 1, className, ...rest }: SkeletonProps) {
  if (lines > 1) {
    return (
      <div className="space-y-2" aria-hidden {...rest}>
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={i}
            className={cn(
              'h-3 animate-pulse rounded-xs bg-paper-sunk',
              // Ragged final line so a block of them reads as text, not bars.
              i === lines - 1 && 'w-3/5',
              className,
            )}
          />
        ))}
      </div>
    );
  }
  return (
    <div
      aria-hidden
      className={cn('h-3 animate-pulse rounded-xs bg-paper-sunk', className)}
      {...rest}
    />
  );
}

export interface EmptyStateProps {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      {icon ? <div className="text-ink-3">{icon}</div> : null}
      <div className="space-y-1">
        <p className="font-display text-base text-ink">{title}</p>
        {description ? (
          <p className="mx-auto max-w-sm text-sm text-ink-2">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
