/**
 * Input adapter registry.
 *
 * The bundled parser is source-agnostic — it extracts flight legs from
 * any tabular PDF whose rows contain a date, two airport codes, two
 * clock times, and a duration. Add operator-specific adapters here only
 * when the generic parser demonstrably can't handle a layout in the
 * field.
 */

import type { InputAdapter } from './types';
import { genericLogbook } from './generic-logbook';

export const inputAdapters: InputAdapter[] = [genericLogbook];

export function getAdapterById(id: string): InputAdapter | undefined {
  return inputAdapters.find((a) => a.id === id);
}
