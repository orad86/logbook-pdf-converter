/**
 * Challenge Group B744 pilot logbook parser.
 *
 * Source format: an operator-issued "PILOT LOGBOOK" PDF with a fixed table
 * (Date, Departure place+time, Arrival place+time, Aircraft, Multi-Pilot
 * Time, Name PIC, Landings, Op C.T., Pilot Function Time, Synthetic
 * Training, Remarks). See docs/PARSER_NOTES.md for layout details.
 *
 * Strategy
 * --------
 * pdfjs gives us a stream of positioned tokens. We bucket items into rows
 * by Y, join each row left-to-right, then match each row against a flight
 * regex. Non-matching rows (page headers, the logo line, the grand-total
 * footer) are skipped. Synthetic-training rows have their own date format
 * (DD/MM/YY) and are emitted with `isSimulator: true`.
 *
 * The parser is text-driven (operates on row text) rather than coordinate-
 * driven; this is robust to small typesetting differences across periods.
 */

import { bucketRows, type PdfDocument } from '@/lib/pdf/extract-text';
import type { FlightLeg, ParseWarning, PilotFunction } from '@/types/flight';
import type { InputAdapter } from './types';

const FLIGHT_ROW = new RegExp(
  [
    '^', // anchored
    '(?<date>\\d{2}[A-Z]{3}\\d{4})\\s+', // 05OCT2025
    '(?<from>[A-Z]{3,4})\\s+(?<out>\\d{2}:\\d{2})\\s+', // TLV 20:53
    '(?<to>[A-Z]{3,4})\\s+(?<in>\\d{2}:\\d{2})(?<plus>\\s*\\+)?\\s+', // LGG 02:22 +
    '(?<actype>\\S+)\\s+(?<reg>4X-[A-Z0-9]+)\\s+', // 74F 4X-ICA
    '(?<mp>\\d{1,2}:\\d{2})\\s+', // 5:29 multi-pilot time
    '(?<pic>[A-Z][A-Z\\s,.\\-]+?)\\s+', // PIC name (greedy-ish)
    '(?<dayLand>\\d+)\\s+(?<ngtLand>\\d+)', // landings day/night
    '(?:\\s+(?<night>\\d{1,2}:\\d{2})\\s+(?<ifr>\\d{1,2}:\\d{2}))?', // optional night/IFR
    '\\s*(?:.*?\\((?<func>FO[STR]?|CKR|CKS|CA|PIC|CRC|CRUISE)\\))?', // optional function tag
    '.*$',
  ].join(''),
);

const SIM_ROW = /^(\d{2})\/(\d{2})\/(\d{2})\s+B744\s+(\d{1,2}:\d{2})\b/;

/** Marker strings used by both `detect()` and the user-facing tests. */
const CHALLENGE_MARKERS = ['Challenge Group', 'PILOT LOGBOOK'];

const MONTHS: Record<string, string> = {
  JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
  JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12',
};

function toIsoDate(ddmmmyyyy: string): string | null {
  const day = ddmmmyyyy.slice(0, 2);
  const mon = MONTHS[ddmmmyyyy.slice(2, 5)];
  const year = ddmmmyyyy.slice(5);
  if (!mon || !/^\d{2}$/.test(day) || !/^\d{4}$/.test(year)) return null;
  return `${year}-${mon}-${day}`;
}

function simIsoDate(dd: string, mm: string, yy: string): string {
  const yyyy = Number(yy) >= 70 ? `19${yy}` : `20${yy}`;
  return `${yyyy}-${mm}-${dd}`;
}

/** Map a remarks-derived role tag to a {@link PilotFunction}. */
function roleToFunction(tag: string | undefined): PilotFunction {
  switch (tag) {
    case 'CA':
    case 'PIC':
      return 'PIC';
    case 'FO':
      return 'FO';
    case 'FOT':
      return 'FOT';
    case 'FOS':
      return 'FOS';
    case 'CRUISE':
      return 'CRUISE';
    case 'CKR':
    case 'CKS':
    case 'CRC':
      // Check / supervisory tags refer to the *other* crew member, not
      // the licence holder. Fall back to FO (the default for this format).
      return 'FO';
    default:
      return 'FO';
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

export const challengeB744: InputAdapter = {
  id: 'challenge-b744',
  label: 'Challenge Group &mdash; B744 pilot logbook',

  detect(doc) {
    const text = doc.fullText;
    let score = 0;
    for (const m of CHALLENGE_MARKERS) if (text.includes(m)) score += 0.45;
    if (/\b4X-IC[A-Z]\b/.test(text)) score += 0.1;
    return Math.min(1, score);
  },

  parse(doc) {
    const legs: FlightLeg[] = [];
    const warnings: ParseWarning[] = [];
    const lines = rowsAsText(doc);

    lines.forEach((line, idx) => {
      const sim = SIM_ROW.exec(line);
      if (sim) {
        const [, dd, mm, yy, total] = sim;
        legs.push({
          date: simIsoDate(dd!, mm!, yy!),
          from: 'SIM',
          to: 'SIM',
          outUtc: '00:00',
          inUtc: total!,
          nextDayArrival: false,
          totalTime: total!,
          aircraftType: 'B744',
          aircraftReg: 'SIM',
          pilotFunction: 'OTHER',
          isSimulator: true,
          remarks: 'Simulator / synthetic training (B744)',
        });
        return;
      }

      const m = FLIGHT_ROW.exec(line);
      if (!m?.groups) return;

      const g = m.groups;
      const isoDate = toIsoDate(g.date!);
      if (!isoDate) {
        warnings.push({ location: `row ${idx}`, message: `bad date: ${g.date}` });
        return;
      }

      legs.push({
        date: isoDate,
        from: g.from!,
        to: g.to!,
        outUtc: g.out!,
        inUtc: g.in!,
        nextDayArrival: Boolean(g.plus),
        totalTime: g.mp!,
        night: g.night,
        ifr: g.ifr,
        aircraftType: g.actype!,
        aircraftReg: g.reg!,
        pic: g.pic!.replace(/\s+/g, ' ').trim(),
        pilotFunction: roleToFunction(g.func),
        dayLandings: Number(g.dayLand),
        nightLandings: Number(g.ngtLand),
        isSimulator: false,
      });
    });

    return { legs, warnings };
  },
};
