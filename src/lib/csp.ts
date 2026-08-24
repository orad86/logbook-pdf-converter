/**
 * Content-Security-Policy for the app.
 *
 * "Your PDFs never leave your browser" is the product claim. Until this
 * existed it was guaranteed by code review plus one Playwright spec —
 * nothing stopped a careless dependency, an inlined analytics snippet, or a
 * compromised build from making a request. `connect-src 'self'` makes the
 * browser refuse, so the guarantee is enforced rather than asserted.
 *
 * Applied twice, because the app ships two ways:
 *   - hosted    → response header, see vercel.json
 *   - Capacitor → <meta http-equiv> in src/app/layout.tsx, since the native
 *                 shell serves from the app bundle with no server to set a
 *                 header
 *
 * csp.test.ts asserts vercel.json still matches this constant, so the two
 * cannot drift apart silently.
 *
 * Directive notes:
 * - `script-src` needs 'unsafe-inline' for Next's bootstrap script and
 *   'wasm-unsafe-eval' because pdfjs compiles a WebAssembly module for some
 *   image filters. Neither weakens the network guarantee, which is the part
 *   that carries the privacy promise.
 * - `worker-src blob:` is required — pdfjs starts its worker from a blob URL.
 * - Fonts are self-hosted by next/font, so no third-party origin needs an
 *   exception. If that ever changes, the build will fail loudly here rather
 *   than quietly start making requests.
 */
/**
 * Directives that only work as a real response header. A <meta> element
 * cannot express them, and browsers log a console warning if it tries —
 * which would trip the smoke spec's "no console errors" assertion.
 */
const HEADER_ONLY = new Set(['frame-ancestors']);

export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-ancestors 'none'",
] as const;

/** Full policy, for the response header. */
export const CSP = CSP_DIRECTIVES.join('; ');

/** Policy for a <meta http-equiv>, minus the directives meta cannot carry. */
export const CSP_META = CSP_DIRECTIVES.filter(
  (d) => !HEADER_ONLY.has(d.split(' ')[0] ?? ''),
).join('; ');
