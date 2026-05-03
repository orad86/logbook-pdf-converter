/**
 * Output adapter registry. Adding a new export profile = one import +
 * one entry. No other file changes.
 */

import type { OutputAdapter } from './types';
import { csvLogten } from './csv-logten';
import { csvForeflight } from './csv-foreflight';
import { csvMccpilotlog } from './csv-mccpilotlog';
import { csvAafelog } from './csv-aafelog';
import { csvSafelog } from './csv-safelog';
import { csvGeneric } from './csv-generic';
import { jsonOutput } from './json';

export const outputAdapters: OutputAdapter[] = [
  csvLogten,
  csvForeflight,
  csvMccpilotlog,
  csvAafelog,
  csvSafelog,
  csvGeneric,
  jsonOutput,
];

export function getOutputAdapterById(id: string): OutputAdapter | undefined {
  return outputAdapters.find((a) => a.id === id);
}
