import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CSP, CSP_META, CSP_DIRECTIVES } from './csp';

/**
 * The policy is applied in two places for two different shipping targets
 * (a response header for the hosted build, a <meta> for the Capacitor
 * bundle). This pins them together — a directive added for one has to reach
 * the other, or the native app quietly runs with a weaker policy than the
 * website.
 */
describe('content security policy', () => {
  const vercel = JSON.parse(
    readFileSync(join(process.cwd(), 'vercel.json'), 'utf8'),
  ) as { headers: Array<{ headers: Array<{ key: string; value: string }> }> };

  const headerValue = vercel.headers
    .flatMap((h) => h.headers)
    .find((h) => h.key === 'Content-Security-Policy')?.value;

  it('vercel.json serves exactly the policy in csp.ts', () => {
    expect(headerValue).toBe(CSP);
  });

  it("keeps connect-src locked to 'self'", () => {
    // The load-bearing directive. If this ever widens, the "PDFs never leave
    // your browser" claim in the App Store listing stops being enforced.
    expect(CSP_DIRECTIVES).toContain("connect-src 'self'");
  });

  it('allows the blob worker pdfjs needs', () => {
    expect(CSP_DIRECTIVES).toContain("worker-src 'self' blob:");
  });

  it('omits header-only directives from the meta form', () => {
    // Browsers warn on the console when <meta> carries frame-ancestors, and
    // the smoke spec fails the build on console noise.
    expect(CSP_META).not.toContain('frame-ancestors');
    expect(CSP).toContain('frame-ancestors');
    // Everything else must still be there.
    expect(CSP_META).toContain("connect-src 'self'");
    expect(CSP_META).toContain("worker-src 'self' blob:");
  });
});
