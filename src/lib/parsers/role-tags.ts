/**
 * Single source of truth for the operator role-tag mapping. The set of
 * recognised tags is paired with their PilotFunction translation here
 * so the regex and the switch can never drift.
 */

import type { PilotFunction } from '@/types/flight';

export const ROLE_TAG_MAP: Record<string, PilotFunction> = {
  PIC: 'PIC',
  CA: 'PIC',
  SIC: 'SIC',
  FO: 'FO',
  FOT: 'FOT',
  FOS: 'FOS',
  CRUISE: 'CRUISE',
};

export const ROLE_TAGS = Object.keys(ROLE_TAG_MAP);

/** Regex matching any plain (unbracketed) role tag. Built from the map. */
export const PLAIN_FUNC_TAG_RE = new RegExp(`^(${ROLE_TAGS.join('|')})$`);

export function mapRoleTag(tag: string): PilotFunction {
  return ROLE_TAG_MAP[tag] ?? 'OTHER';
}
