/**
 * Output adapter registry. Adding a new export profile = one import +
 * one entry. No other file changes.
 */

import type { OutputAdapter } from './types';
import { csvLogten } from './csv-logten';

export const outputAdapters: OutputAdapter[] = [csvLogten];

export function getOutputAdapterById(id: string): OutputAdapter | undefined {
  return outputAdapters.find((a) => a.id === id);
}
