/**
 * Output adapter contract. Each logbook app's CSV (or other) format has
 * one adapter. Adapters are pure functions over FlightLeg[] and an
 * optional ExportOptions; they don't read state or do I/O.
 *
 * See docs/PLUGIN_API.md and docs/EXPORT_FORMATS.md.
 */

import type { FlightLeg } from '@/types/flight';

export type DateFormat = 'iso' | 'us' | 'eu';
export type TimeFormat = 'hhmm' | 'decimal';

export interface ExportOptions {
  /** Date format applied to every date column. Default: 'iso'. */
  dateFormat?: DateFormat;
  /** Time format applied to every time column. Default: 'hhmm'. */
  timeFormat?: TimeFormat;
  /** CSV delimiter. Default: ','. Ignored by JSON adapter. */
  delimiter?: ',' | ';' | '\t';
  /** Drop legs flagged as simulator. Default: true. */
  excludeSimulator?: boolean;
}

export interface ColumnSpec {
  /** Stable identifier (used for custom-mapping persistence). Never rename. */
  id: string;
  /** Header row text. Users can override this in the column-mapper UI. */
  header: string;
  /** Project a leg into the column's string value, given options. */
  project: (leg: FlightLeg, opts: Required<ExportOptions>) => string;
}

export interface OutputAdapter {
  /** Stable identifier ('csv-logten', 'csv-foreflight', ...). Never rename. */
  id: string;
  /** Human label for the export menu. */
  label: string;
  /** MIME type for the download Blob. */
  mimeType: string;
  /** File extension (no dot). */
  fileExtension: string;
  /** Default column order for this profile. */
  columns: ColumnSpec[];
  /** Serialize legs to a Blob using the profile defaults + caller opts. */
  format(legs: FlightLeg[], opts?: ExportOptions): Blob;
}

export const DEFAULT_OPTIONS: Required<ExportOptions> = {
  dateFormat: 'iso',
  timeFormat: 'hhmm',
  delimiter: ',',
  excludeSimulator: true,
};

export function withDefaults(opts: ExportOptions = {}): Required<ExportOptions> {
  return { ...DEFAULT_OPTIONS, ...opts };
}
