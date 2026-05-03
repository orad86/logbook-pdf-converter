/**
 * Sanitized row-text fixtures for the generic parser.
 *
 * Two distinct logbook layouts are represented to prove the parser is
 * source-agnostic: a wide multi-pilot airline table (Layout A) and a
 * dense per-leg crew-member report (Layout B). Header strings are
 * generic (no operator names); pilot / crew names are placeholders.
 */

export const LAYOUT_A_HEADER_LINES = [
  'PILOT LOGBOOK',
  'Report Date 30APR2026 09:08 Period 05OCT2025 - 29APR2026',
  'Date Departure Arrival Aircraft Multi-Pilot Time Name PIC Landings Operational C.T. Pilot Function Time Synthetic Training Dev. Ses. Remarks LVIS',
];

/**
 * Layout A: date + from + out + to + in [+] + acType + reg + block +
 * picName + landings (+ optional night/IFR). Operator-style multi-pilot
 * airline logbook table.
 */
export const LAYOUT_A_FLIGHT_LINES = [
  '05OCT2025 AAA 20:53 BBB 02:22 + 74F XX-AAA 5:29 PILOTA, FIRSTA 1 0 0:00 5:29',
  // Same-day flight whose remarks contain a `+` in crew-composition
  // notation. The parser must NOT flag this as next-day arrival.
  '06OCT2025 BBB 05:32 AAA 09:51 74F XX-AAA 4:19 PILOTB, FIRSTB 0 0 0:00 4:19 (FOS) + (CKR)MENASHE',
  '31OCT2025 AAA 14:00 CCC 02:14 + 74F XX-AAB 12:14 PILOTC, FIRSTC 0 0 0:00 12:14',
  '03NOV2025 AAA 03:56 DDD 05:42 74F XX-AAB 1:46 PILOTB, FIRSTB 1 0 0:00 1:46',
  '10DEC2025 BBB 09:41 EEE 11:29 74F XX-AAA 1:48 PILOTE, FIRSTE 1 0 1:48 1:48',
  '20DEC2025 AAA 17:24 CCC 05:50 + 74F XX-AAB 12:26 PILOTE, FIRSTE 1 0 0:00 12:26',
];

/** Sim-training rows with DD/MM/YY date and a single duration. */
export const LAYOUT_A_SIM_LINES = [
  '14/10/25 B744 4:00',
  '15/10/25 B744 4:00',
];

export const LAYOUT_A_FOOTER_LINES = [
  'subtotal / 74F 422:35',
  'GRAND TOTAL 36 0 15:51 422:35 24:00',
];

/**
 * Layout B: date + acType + reg + flightNo + trip + off + adep + ades +
 * on + block + flight + night + inst + takeoffs + landings + <func>/func +
 * com + fdp + duty + dist + bh. Per-leg crew-member report; ICAO airports;
 * `<FOO>` angle-brackets mark the licence holder as pilot flying.
 */
export const LAYOUT_B_HEADER_LINES = [
  'Flights by Crew Member',
  'Date of Issue 14-04-2026',
  '01-01-2026 - 31-03-2026',
  'Block Flight time Sectors',
  'Total 153:15 153:15 70',
  'C650 153:15 153:15 70',
];

/**
 * Note: real-world sources print PIC / COM names in mixed case (e.g.
 * 'Tzalah'), not all-caps. We mirror that here so the test exercises
 * the same code path real data does.
 */
export const LAYOUT_B_FLIGHT_LINES = [
  '05-01-2026 C650 YY-AAA YYAAA 01-2026/3 06:55 LLAA LLBB 08:05 01:10 01:10 00:00 00:55 0 1 <FO> Coma 09:30 09:30 212 01:10',
  '05-01-2026 C650 YY-AAA YYAAA 01-2026/3 14:15 LLBB LLAA 15:30 01:15 01:15 00:00 01:05 0 1 FO Coma 09:30 09:30 212 01:15',
  '08-01-2026 C650 YY-AAB YYAAB 01-2026/7 21:15 LLCC LLAA 01:05 03:50 03:50 00:00 03:40 0 1 FO Comb 1151 03:50',
  '14-02-2026 C650 YY-AAA YYAAA 02-2026/9 07:40 LLAA LLDD 10:35 02:55 02:55 00:00 02:45 0 1 FO Comb 06:25 06:25 842 02:55',
];

export const LAYOUT_B_FOOTER_LINES = [
  '153:15 153:15 00:00 140:54 0 190:10 190:10 47968 153:15',
  'Position marked between < and > designates pilot flying',
  'Powered by TCPDF (www.tcpdf.org)',
];
