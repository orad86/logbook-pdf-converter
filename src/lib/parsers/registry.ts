/**
 * Input adapter registry. Adding a new operator format = one import + one
 * entry in this array. No other file changes.
 */

import type { InputAdapter } from './types';
import { challengeB744 } from './challenge-b744';
import { eloC650 } from './elo-c650';

export const inputAdapters: InputAdapter[] = [challengeB744, eloC650];

export function getAdapterById(id: string): InputAdapter | undefined {
  return inputAdapters.find((a) => a.id === id);
}
