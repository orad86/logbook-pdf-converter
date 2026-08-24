/**
 * Canonical flight-leg model. The contract between every InputAdapter
 * (parser) and every OutputAdapter (exporter).
 *
 * Adding or renaming a field is a model-version bump &mdash; see docs/MODEL.md.
 * Optional fields are intentionally kept optional so partial source data
 * (e.g. a PDF that omits night/IFR breakdown) doesn't force adapters to
 * fabricate values.
 */

export type PilotFunction =
  | 'PIC' // Captain
  | 'SIC' // Second-in-command (most common FO designation in US logbooks)
  | 'FO' // First Officer (operator-side label)
  | 'FOT' // FO under training
  | 'FOS' // FO supervisory / safety
  | 'CRUISE' // Cruise relief pilot
  | 'OTHER';

/**
 * Add `days` to an ISO `YYYY-MM-DD` date string. Pure date math, no
 * timezone effects. Negative values are allowed.
 */
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (
    y === undefined || m === undefined || d === undefined ||
    !Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)
  ) {
    return isoDate;
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Arrival date for a leg: the leg date + 1 if `nextDayArrival`, else
 * the leg date itself.
 */
export function arrivalDate(leg: Pick<FlightLeg, 'date' | 'nextDayArrival'>): string {
  return leg.nextDayArrival ? addDays(leg.date, 1) : leg.date;
}

export interface FlightLeg {
  /** ISO 'YYYY-MM-DD' &mdash; UTC date of departure (out). */
  date: string;
  /** Departure airport, ICAO/IATA as printed on the source. */
  from: string;
  /** Arrival airport, ICAO/IATA as printed on the source. */
  to: string;
  /** UTC out time, 'HH:mm'. Empty for simulator rows, which have a
   *  duration but no departure clock time — see `totalTime`. */
  outUtc: string;
  /** UTC in time, 'HH:mm'. Empty for simulator rows, for the same reason
   *  as {@link FlightLeg.outUtc}.
   *
   *  Already rolled to next day if applicable; the
   *  in-time is always >= out-time on the same calendar day boundary, but
   *  consumers should prefer the explicit `inDate` derived from `date` +
   *  `nextDayArrival`. */
  inUtc: string;
  /** True iff the arrival rolled past midnight relative to departure. */
  nextDayArrival: boolean;
  /** Block (gate-to-gate) time, 'HH:mm'. */
  totalTime: string;
  /** Night time, 'HH:mm'. Optional. */
  night?: string;
  /** Instrument time, 'HH:mm'. Optional. */
  ifr?: string;
  /** Aircraft type code as printed in the source (e.g. ICAO type designator). */
  aircraftType: string;
  /** Aircraft registration as printed in the source. */
  aircraftReg: string;
  /** PIC name, exactly as printed. */
  pic?: string;
  /** SIC / second-pilot name, exactly as printed. Optional &mdash; not
   *  every source records the second crew member, and parsers may not
   *  fill this even when the source does. Exporters that have a column
   *  for the second pilot should populate it from here. */
  sic?: string;
  /** Pilot function for the entry. */
  pilotFunction: PilotFunction;
  /** True if this pilot was the pilot flying for the leg. */
  pilotFlying?: boolean;
  /** Day landings count. */
  dayLandings?: number;
  /** Night landings count. */
  nightLandings?: number;
  /** Free-form remarks (crew composition, training markers, etc.). */
  remarks?: string;
  /** True for simulator / synthetic training device sessions. */
  isSimulator: boolean;
  /** Flight number, if present in the source. */
  flightNumber?: string;
  /** Distance in NM, if the source provides it. */
  distanceNm?: number;
}

export interface ParseWarning {
  /** Source line number, page number, or row index &mdash; whatever the
   *  parser found most useful. */
  location: string;
  message: string;
}

export interface ParseResult {
  legs: FlightLeg[];
  warnings: ParseWarning[];
}
