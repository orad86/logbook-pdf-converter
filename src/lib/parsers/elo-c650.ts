/**
 * ELO "Flights by Crew Member" parser (C650 / Citation).
 *
 * Source format: a per-leg-row report keyed by date (DD-MM-YYYY) with
 * OFF/ON block times, ADEP/ADES (ICAO), pilot function (`<FO>` for
 * pilot-flying, plain `FO` otherwise), FDP/duty, distance, block hours.
 *
 * Footer rows ("Position marked between < and > designates pilot flying",
 * the grand-total line) and the period summary block are skipped.
 *
 * Next-day arrivals are inferred from `on < off` (no explicit marker
 * exists in this format).
 */

import { bucketRows, type PdfDocument } from '@/lib/pdf/extract-text';
import type { FlightLeg, ParseWarning, PilotFunction } from '@/types/flight';
import type { InputAdapter } from './types';

const ELO_MARKERS = ['Flights by Crew Member', 'Position marked between'];

const FLIGHT_ROW = new RegExp(
  [
    '^', // anchored
    '(?<date>\\d{2}-\\d{2}-\\d{4})\\s+', // 05-01-2026
    '(?<actype>C\\d{3,4}|[A-Z]{1,2}\\d{2,4}[A-Z]?)\\s+', // C650 / B744 / etc.
    '(?<reg>4X-[A-Z0-9]+)\\s+', // 4X-CZB
    '(?<flightno>\\S+)\\s+', // 4XCZB or similar
    '(?<trip>\\S+)\\s+', // 01-2026/3
    '(?<off>\\d{2}:\\d{2})\\s+', // OFF
    '(?<adep>[A-Z]{4})\\s+(?<ades>[A-Z]{4})\\s+', // ICAO/ICAO
    '(?<on>\\d{2}:\\d{2})\\s+', // ON
    '(?<block>\\d{2}:\\d{2})\\s+', // Block
    '(?<flight>\\d{2}:\\d{2})\\s+', // Flight time
    '(?<night>\\d{2}:\\d{2})\\s+', // Night
    '(?<inst>\\d{2}:\\d{2})\\s+', // Instrument
    '(?<takeoffs>\\d+)\\s+', // T/O
    '(?<landings>\\d+)\\s+', // LND
    '(?<flying><)?(?<func>[A-Z]+)>?\\s+', // <FO> or FO
    '(?<com>[A-Za-z][A-Za-z\\-\\s]*?)', // COM (often a name)
    '(?:\\s+(?<fdp>\\d{2}:\\d{2})\\s+(?<duty>\\d{2}:\\d{2}))?', // optional FDP/duty
    '(?:\\s+(?<dist>\\d+))?', // optional distance NM
    '(?:\\s+(?<bh>\\d{2}:\\d{2}))?', // optional block hours summary
    '\\s*$',
  ].join(''),
);

function toIsoDate(ddmmyyyy: string): string | null {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(ddmmyyyy);
  if (!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function inferNextDay(off: string, on: string): boolean {
  const [oh, om] = off.split(':').map(Number);
  const [nh, nm] = on.split(':').map(Number);
  if (oh === undefined || om === undefined || nh === undefined || nm === undefined) {
    return false;
  }
  return nh * 60 + nm < oh * 60 + om;
}

function mapFunction(tag: string): PilotFunction {
  switch (tag) {
    case 'PIC':
    case 'CA':
      return 'PIC';
    case 'SIC':
      return 'SIC';
    case 'FO':
      return 'FO';
    case 'FOT':
      return 'FOT';
    case 'FOS':
      return 'FOS';
    case 'CRUISE':
      return 'CRUISE';
    default:
      return 'OTHER';
  }
}

function rowsAsText(doc: PdfDocument): string[] {
  const lines: string[] = [];
  for (const page of doc.pages) {
    const rows = bucketRows(page.items);
    for (const row of rows) {
      const text = row.map((it) => it.str.trim()).filter(Boolean).join(' ');
      if (text) lines.push(text.replace(/\s+/g, ' ').trim());
    }
  }
  return lines;
}

export const eloC650: InputAdapter = {
  id: 'elo-c650',
  label: 'ELO &mdash; Flights by Crew Member (C650)',

  detect(doc) {
    const text = doc.fullText;
    let score = 0;
    for (const m of ELO_MARKERS) if (text.includes(m)) score += 0.45;
    if (/\b4X-C[A-Z]{2}\b/.test(text)) score += 0.1;
    return Math.min(1, score);
  },

  parse(doc) {
    const legs: FlightLeg[] = [];
    const warnings: ParseWarning[] = [];

    for (const [idx, line] of rowsAsText(doc).entries()) {
      // Cheap pre-filter: real flight rows always start with a date.
      if (!/^\d{2}-\d{2}-\d{4}\s/.test(line)) continue;

      const m = FLIGHT_ROW.exec(line);
      if (!m?.groups) {
        warnings.push({ location: `row ${idx}`, message: `unmatched flight row: ${line.slice(0, 60)}…` });
        continue;
      }

      const g = m.groups;
      const isoDate = toIsoDate(g.date!);
      if (!isoDate) {
        warnings.push({ location: `row ${idx}`, message: `bad date: ${g.date}` });
        continue;
      }

      legs.push({
        date: isoDate,
        from: g.adep!,
        to: g.ades!,
        outUtc: g.off!,
        inUtc: g.on!,
        nextDayArrival: inferNextDay(g.off!, g.on!),
        totalTime: g.block!,
        night: g.night === '00:00' ? undefined : g.night,
        ifr: g.inst === '00:00' ? undefined : g.inst,
        aircraftType: g.actype!,
        aircraftReg: g.reg!,
        pilotFunction: mapFunction(g.func!),
        pilotFlying: Boolean(g.flying),
        dayLandings: Number(g.landings),
        flightNumber: g.flightno,
        distanceNm: g.dist ? Number(g.dist) : undefined,
        isSimulator: false,
        remarks: g.com?.trim() ? `COM ${g.com.trim()}` : undefined,
      });
    }

    return { legs, warnings };
  },
};
