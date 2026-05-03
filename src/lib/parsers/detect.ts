/**
 * Format auto-detection.
 *
 * Runs every registered InputAdapter's `detect()` against the document
 * and picks the highest-scoring one above {@link DETECT_THRESHOLD}. If
 * no adapter clears the bar, returns null and the UI prompts the user
 * to pick one manually (or to file a `parser_request` issue with the
 * PDF redacted).
 */

import type { PdfDocument } from '@/lib/pdf/extract-text';
import type { InputAdapter } from './types';
import { inputAdapters } from './registry';

export const DETECT_THRESHOLD = 0.5;

export interface DetectionResult {
  /** Best-matching adapter, or null if no adapter cleared the threshold. */
  adapter: InputAdapter | null;
  /** Score for the best adapter (0..1). */
  confidence: number;
  /** Per-adapter scores, sorted high-to-low &mdash; useful in the UI. */
  scores: Array<{ adapter: InputAdapter; score: number }>;
}

export function detectFormat(
  doc: PdfDocument,
  adapters: InputAdapter[] = inputAdapters,
): DetectionResult {
  const scores = adapters
    .map((adapter) => ({ adapter, score: adapter.detect(doc) }))
    .sort((a, b) => b.score - a.score);

  const top = scores[0];
  if (!top || top.score < DETECT_THRESHOLD) {
    return { adapter: null, confidence: top?.score ?? 0, scores };
  }
  return { adapter: top.adapter, confidence: top.score, scores };
}
