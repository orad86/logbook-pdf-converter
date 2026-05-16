/**
 * Shared helper that turns a profile's column schema into a full
 * OutputAdapter implementation. Every CSV profile (LogTen, ForeFlight,
 * MccPilotLog, AAFelog, Generic) is built on this.
 */

import type { FlightLeg } from '@/types/flight';
import type { ColumnSpec, ExportOptions, OutputAdapter } from './types';
import { withDefaults } from './types';
import { toCsv } from './format';

const UTF8_BOM = '﻿';

interface CsvAdapterSpec {
  id: string;
  label: string;
  columns: ColumnSpec[];
  /** Prepend a UTF-8 BOM (U+FEFF) to the output. Some loaders require
   *  it to interpret non-ASCII headers / data correctly. Default: false. */
  bom?: boolean;
}

export function makeCsvAdapter(spec: CsvAdapterSpec): OutputAdapter {
  return {
    id: spec.id,
    label: spec.label,
    mimeType: 'text/csv;charset=utf-8',
    fileExtension: 'csv',
    columns: spec.columns,
    format(legs: FlightLeg[], opts?: ExportOptions) {
      const o = withDefaults(opts);
      const filtered = o.excludeSimulator ? legs.filter((l) => !l.isSimulator) : legs;
      const rows: string[][] = [
        spec.columns.map((c) => c.header),
        ...filtered.map((leg) => spec.columns.map((c) => c.project(leg, o))),
      ];
      const body = toCsv(rows, o.delimiter);
      const csv = spec.bom ? UTF8_BOM + body : body;
      return new Blob([csv], { type: 'text/csv;charset=utf-8' });
    },
  };
}
