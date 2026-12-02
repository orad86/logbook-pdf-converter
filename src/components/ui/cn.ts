/**
 * Conditional class names.
 *
 * The house version of this helper (skytutor-agent's `lib/cn.ts`) is
 * `twMerge(clsx(inputs))`. This app deliberately ships neither dependency —
 * see the "no deps without a specific reason" rule in CONTRIBUTING.md — so this is
 * the clsx half only: flatten the conditional forms, drop falsy values, join.
 *
 * What that costs us is `tailwind-merge`'s conflict resolution. With it,
 * `cn("bg-accent", className)` lets a caller's `bg-danger` beat the component
 * default; without it both classes survive and the winner is whichever
 * Tailwind emitted last, which is source order, not call order.
 *
 * That is an acceptable trade here and not in a published package: every
 * caller lives in this repo, and the convention is to pass `className` for
 * layout (margins, widths, grid placement) rather than to re-colour a
 * primitive. A variant that needs different colours gets a variant prop.
 * If this ever moves into a shared package, restore twMerge.
 */

export type ClassValue = string | number | null | undefined | false | ClassValue[];

export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];
  for (const input of inputs) {
    if (!input) continue;
    if (Array.isArray(input)) {
      const nested = cn(...input);
      if (nested) out.push(nested);
    } else {
      out.push(String(input));
    }
  }
  return out.join(' ');
}
