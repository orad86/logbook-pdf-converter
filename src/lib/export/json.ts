/**
 * JSON export profile &mdash; pretty-printed array of FlightLeg objects.
 *
 * Useful for power users who want to script post-processing or feed
 * downstream tooling. Honours `excludeSimulator` from ExportOptions but
 * ignores delimiter / dateFormat / timeFormat (the JSON is the canonical
 * model verbatim &mdash; the very point of having JSON output).
 */

import type { OutputAdapter, ExportOptions } from './types';
import { withDefaults } from './types';

export const jsonOutput: OutputAdapter = {
  id: 'json',
  label: 'JSON (canonical FlightLeg array)',
  mimeType: 'application/json;charset=utf-8',
  fileExtension: 'json',
  columns: [],
  format(legs, opts: ExportOptions = {}) {
    const o = withDefaults(opts);
    const filtered = o.excludeSimulator ? legs.filter((l) => !l.isSimulator) : legs;
    const text = JSON.stringify(filtered, null, 2);
    return new Blob([text], { type: 'application/json;charset=utf-8' });
  },
};
