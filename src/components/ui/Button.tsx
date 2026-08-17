import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  // Filled accent with an inverse label. --accent-strong (not --accent) is
  // the fill because only the darker value clears AA against white text.
  primary:
    'bg-accent-strong text-ink-inverse hover:bg-accent active:bg-accent-strong ' +
    'disabled:bg-rule disabled:text-ink-3',
  // The default for most controls: paper with a hairline, like a chart legend box.
  secondary:
    'bg-paper-raised text-ink border border-rule-strong hover:bg-paper-sunk ' +
    'disabled:text-ink-3 disabled:bg-paper disabled:border-rule',
  ghost:
    'bg-transparent text-ink-2 hover:bg-paper-sunk hover:text-ink ' +
    'disabled:text-ink-3 disabled:hover:bg-transparent',
  danger:
    'bg-transparent text-danger border border-danger/40 hover:bg-danger-wash ' +
    'disabled:text-ink-3 disabled:border-rule disabled:hover:bg-transparent',
};

// Heights are the tap-target floor, not just a look: `sm` at h-8 is only for
// controls inside a dialog that already has a large primary action.
const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-base gap-2',
};

/**
 * Shared class string, exported so an anchor or Next `<Link>` can adopt the
 * button appearance without this component having to know about routing —
 * components/ui must never import next/link.
 */
export function buttonClasses(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(
    'inline-flex items-center justify-center rounded-sm font-medium whitespace-nowrap',
    'transition-colors duration-[--dur-fast] ease-out',
    'disabled:cursor-not-allowed',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  iconStart,
  iconEnd,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...rest}>
      {iconStart}
      {children}
      {iconEnd}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Required — an icon-only control has no text to name it. */
  label: string;
  icon: ReactNode;
  variant?: ButtonVariant;
}

/**
 * Square icon-only control. Fixed at 44px because every current use is a
 * touch target on iPhone (the column reorder arrows, modal close), and 44pt
 * is Apple's documented minimum. The icon itself stays small; the padding
 * does the work.
 */
export function IconButton({
  label,
  icon,
  variant = 'ghost',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-sm',
        'transition-colors duration-[--dur-fast] ease-out',
        'disabled:cursor-not-allowed disabled:opacity-40',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
}
