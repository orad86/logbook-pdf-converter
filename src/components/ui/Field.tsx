'use client';

import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { cn } from './cn';

/**
 * Shared control chrome. `focus:outline-none` is deliberately NOT used — the
 * global :focus-visible ring in the theme bridge is the single source of
 * focus styling, and removing the outline here would silently opt these
 * controls out of it.
 */
const CONTROL =
  'w-full rounded-sm border border-rule-strong bg-paper-raised px-3 py-2 text-sm text-ink ' +
  'placeholder:text-ink-3 transition-colors duration-(--dur-fast) ' +
  'hover:border-ink-3 disabled:cursor-not-allowed disabled:bg-paper-sunk disabled:text-ink-3';

const INVALID = 'border-danger hover:border-danger';

export interface FieldProps {
  label: ReactNode;
  /** Rendered with role="alert" so it is announced when it appears. */
  error?: string | null;
  hint?: ReactNode;
  className?: string;
  children: (props: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode;
}

/**
 * Label + control + hint/error wrapper.
 *
 * Uses a render prop rather than cloning children so the id/aria wiring is
 * explicit and impossible to drop.
 */
export function Field({ label, error, hint, className, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-xs font-medium text-ink-2">
        {label}
      </label>

      {children({ id, describedBy, invalid: Boolean(error) })}

      {error ? (
        <p id={errorId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-ink-2">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function Input({ invalid, className, ...rest }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(CONTROL, invalid && INVALID, className)}
      {...rest}
    />
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export function Select({ invalid, className, children, ...rest }: SelectProps) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(CONTROL, 'cursor-pointer', invalid && INVALID, className)}
      {...rest}
    >
      {children}
    </select>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** Visible text. Pass `null` for a bare checkbox that another element names. */
  label: ReactNode;
}

export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label
      className={cn(
        'inline-flex items-center gap-2 text-sm text-ink-2',
        rest.disabled ? 'cursor-not-allowed text-ink-3' : 'cursor-pointer',
        className,
      )}
    >
      <input
        type="checkbox"
        className="size-4 shrink-0 accent-(--accent-strong)"
        {...rest}
      />
      {label}
    </label>
  );
}
