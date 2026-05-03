/**
 * Output adapter registry. Adding a new export profile = one import +
 * one entry. No other file changes.
 */

import type { OutputAdapter } from './types';
import { csvLogten } from './csv-logten';
import { csvForeflight } from './csv-foreflight';

export const outputAdapters: OutputAdapter[] = [csvLogten, csvForeflight];

export function getOutputAdapterById(id: string): OutputAdapter | undefined {
  return outputAdapters.find((a) => a.id === id);
}
