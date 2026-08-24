import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Keep the onboarding docs honest about the source tree.
 *
 * `docs/CODE_TOUR.md` opens with "read this once; the file paths below stay
 * stable", and it is the first document a new contributor is pointed at.
 * Both it and `docs/ARCHITECTURE.md` silently fell a whole release behind
 * when the design system added `app/theme/`, `components/ui/` and
 * `components/brand/` — nothing failed, the docs just quietly became wrong.
 *
 * This is deliberately shallow: it checks that every directory under `src/`
 * is at least mentioned, not that the prose is accurate. It catches the
 * failure that actually happened (a new directory nobody documented) without
 * turning every doc edit into a test failure.
 */

const ROOT = process.cwd();
const DOCS = ['docs/ARCHITECTURE.md', 'docs/CODE_TOUR.md'];

/** Directories under src/, as `app/theme`-style paths. */
function sourceDirs(base: string, prefix = ''): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(base)) {
    const full = join(base, entry);
    if (!statSync(full).isDirectory()) continue;
    const rel = prefix ? `${prefix}/${entry}` : entry;
    out.push(rel);
    out.push(...sourceDirs(full, rel));
  }
  return out;
}

describe('docs stay in step with the tree', () => {
  const dirs = sourceDirs(join(ROOT, 'src'));

  it('finds directories to check', () => {
    expect(dirs.length).toBeGreaterThan(3);
  });

  it.each(DOCS)('%s mentions every directory under src/', (docPath) => {
    const doc = readFileSync(join(ROOT, docPath), 'utf8');
    const missing = dirs.filter((dir) => {
      // A leaf name is enough — the docs render the tree indented, so
      // "theme/" appears without its "app/" prefix on the same line.
      const leaf = dir.split('/').pop()!;
      return !doc.includes(`${dir}/`) && !doc.includes(`${leaf}/`);
    });
    expect(
      missing,
      `${docPath} does not mention: ${missing.join(', ')}. Add them, or the ` +
        `next contributor reads a tree that no longer exists.`,
    ).toEqual([]);
  });
});
