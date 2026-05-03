/**
 * Input adapter contract. Each operator's PDF format has one adapter.
 * Adapters are pure functions over the {@link PdfDocument} produced by
 * `src/lib/pdf/extract-text.ts` &mdash; they must not call pdfjs directly.
 *
 * See docs/PLUGIN_API.md.
 */

import type { PdfDocument } from '@/lib/pdf/extract-text';
import type { ParseResult } from '@/types/flight';

export interface InputAdapter {
  /** Stable identifier (`'challenge-b744'`, `'elo-c650'`). Used as the
   *  registry key and persisted in saved column mappings. Never rename. */
  id: string;
  /** Human label for the format picker. */
  label: string;
  /**
   * Returns a confidence score in [0, 1] that this adapter can parse the
   * document. Adapters should be conservative: 1.0 means "I'm sure",
   * < 0.5 means "probably not me". The dispatcher picks the highest.
   */
  detect(doc: PdfDocument): number;
  /**
   * Parse the document into canonical flight legs + non-fatal warnings.
   * Must never throw on malformed rows &mdash; push a warning and continue.
   */
  parse(doc: PdfDocument): ParseResult;
}
