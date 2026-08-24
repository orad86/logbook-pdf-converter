import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Guard against Tailwind v3 custom-property syntax surviving into v4.
 *
 * In v3, `duration-[--dur-fast]` was shorthand: the bare `--x` inside the
 * brackets got wrapped in `var()`. Tailwind v4 dropped that. It still parses
 * the class and still emits a declaration, but the declaration is
 *
 *     transition-duration: --dur-fast;
 *
 * which is not valid CSS, so browsers drop it and the property silently
 * falls back to its default. No build error, no lint error, nothing in the
 * console — the only symptom is the wrong colour or timing on screen.
 *
 * This shipped once: every checkbox in the app rendered in the browser's
 * default blue instead of --accent-strong, because `accent-[--accent-strong]`
 * was carried over verbatim from the upstream house components.
 *
 * The v4 spelling is `duration-(--dur-fast)`, or the explicit
 * `duration-[var(--dur-fast)]`.
 */

const SRC = join(process.cwd(), 'src');

/** Every .ts/.tsx under src, minus tests. */
function sourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      sourceFiles(full, acc);
    } else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

// `-[--foo]` preceded by a utility name, e.g. accent-[--x], duration-[--x].
// Deliberately does not match `max-h-[32rem]` or `max-w-[14ch]`, which are
// ordinary arbitrary values and entirely valid.
const V3_VAR_SYNTAX = /[a-z][a-z0-9-]*-\[--[a-z0-9-]+\]/g;

describe('theme syntax', () => {
  const files = sourceFiles(SRC);

  it('finds source files to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files.map((f) => [f.replace(`${process.cwd()}/`, ''), f]))(
    '%s uses the v4 (--var) spelling, not v3 [--var]',
    (rel, full) => {
      const hits = readFileSync(full, 'utf8').match(V3_VAR_SYNTAX) ?? [];
      expect(
        hits,
        `${rel} uses Tailwind v3 arbitrary-property syntax. v4 emits this as an ` +
          `invalid declaration that browsers discard silently. Use (--var) instead.`,
      ).toEqual([]);
    },
  );
});
