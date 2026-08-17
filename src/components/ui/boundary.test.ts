import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Portability guard for src/components/ui, ported from skytutor-agent's
 * __tests__/ui-boundary.test.ts.
 *
 * These primitives are a copy of the house layer. The value of that only
 * survives if they stay a copy — the moment one of them reaches for an app
 * type, a hardcoded colour, or a font loader, re-syncing against the upstream
 * house layer stops being a diff and becomes a merge.
 *
 * See docs/DESIGN.md.
 */

const UI_DIR = join(process.cwd(), 'src/components/ui');

function sourceFiles(): string[] {
  return readdirSync(UI_DIR).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.test.ts'));
}

/** Import specifiers, e.g. `./cn` or `react`. */
function importsOf(source: string): string[] {
  const out: string[] = [];
  const re = /(?:^|\n)\s*import\s[^'"]*from\s*['"]([^'"]+)['"]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(source)) !== null) out.push(m[1]!);
  return out;
}

describe('components/ui boundary', () => {
  const files = sourceFiles();

  it('has source files to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)('%s imports only react and its own siblings', (file) => {
    const specifiers = importsOf(readFileSync(join(UI_DIR, file), 'utf8'));
    const forbidden = specifiers.filter(
      (s) => !(s === 'react' || s === 'react-dom' || s.startsWith('./')),
    );
    expect(
      forbidden,
      `${file} may not import application code — components/ui must stay liftable into a shared package`,
    ).toEqual([]);
  });

  it.each(files)('%s uses tokens, not literal hex colours', (file) => {
    const source = readFileSync(join(UI_DIR, file), 'utf8');
    // Three-, four-, six- and eight-digit hex, word-bounded so SVG path data
    // ("M12 3v2") and Tailwind arbitrary values are not false positives.
    const hexes = source.match(/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g) ?? [];
    expect(
      hexes,
      `${file} should reference CSS variables or Tailwind token utilities, not literal hex`,
    ).toEqual([]);
  });

  // Checked against import specifiers rather than raw text: prose in a doc
  // comment is allowed to name next/font, code is not.
  it.each(files)('%s does not reach for a framework module', (file) => {
    const specifiers = importsOf(readFileSync(join(UI_DIR, file), 'utf8'));
    const next = specifiers.filter((s) => s === 'next' || s.startsWith('next/'));
    expect(
      next,
      `${file} must not import next/* — fonts are bound to --type-* by the host app, and routing belongs to the caller`,
    ).toEqual([]);
  });
});
