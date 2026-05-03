/**
 * Input adapter registry. Adding a new operator format = one import + one
 * entry in this array. No other file changes.
 */

import type { InputAdapter } from './types';
import { challengeB744 } from './challenge-b744';

export const inputAdapters: InputAdapter[] = [challengeB744];

export function getAdapterById(id: string): InputAdapter | undefined {
  return inputAdapters.find((a) => a.id === id);
}
