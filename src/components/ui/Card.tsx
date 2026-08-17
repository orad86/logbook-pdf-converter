import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Draws the double chart neatline (hairline / paper gutter / hairline)
   * instead of a single rule. Reserve it for hero surfaces — the dropzone,
   * the 404 — or it stops reading as special.
   */
  plate?: boolean;
}

export function Card({ plate = false, className, children, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-md bg-paper-raised',
        plate ? 'neatline' : 'border border-rule shadow-sm',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

// `title` is omitted from the base attributes deliberately: the DOM's own
// `title` is a tooltip string, and ours is renderable content.
export interface CardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode;
  /** Right-aligned slot for controls. */
  actions?: ReactNode;
  description?: ReactNode;
}

export function CardHeader({ title, actions, description, className, ...rest }: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-4 border-b border-rule px-4 py-3',
        className,
      )}
      {...rest}
    >
      <div className="min-w-0">
        <h3 className="truncate font-display text-sm font-semibold text-ink">{title}</h3>
        {description ? <p className="mt-0.5 text-xs text-ink-2">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function CardBody({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('p-4', className)} {...rest}>
      {children}
    </div>
  );
}
