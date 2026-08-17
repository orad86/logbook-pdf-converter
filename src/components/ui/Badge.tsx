import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export type BadgeTone = 'neutral' | 'accent' | 'nav' | 'ok' | 'warn' | 'danger';

// The universal status recipe: bg-{tone}-wash, text-{tone}, border-{tone}/30.
// `neutral` reads on --paper-raised; it uses --ink-2 rather than the house's
// --ink-3 because --ink-3 on --paper-sunk lands at ~4.4:1, under AA for text
// this size. See docs/DESIGN.md.
const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-paper-sunk text-ink-2 border-rule-strong',
  accent: 'bg-accent-wash text-accent-text border-accent/30',
  nav: 'bg-nav-wash text-nav border-nav/30',
  ok: 'bg-ok-wash text-ok border-ok/30',
  warn: 'bg-warn-wash text-warn border-warn/30',
  danger: 'bg-danger-wash text-danger border-danger/30',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  icon?: ReactNode;
  /** Pill shape for counts and status dots; default is the squarer plate tag. */
  pill?: boolean;
}

export function Badge({
  tone = 'neutral',
  icon,
  pill = false,
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 border px-1.5 py-0.5 text-2xs font-medium',
        pill ? 'rounded-pill' : 'rounded-xs',
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </span>
  );
}
