/**
 * Redacted ELO "Flights by Crew Member" row fixtures (C650).
 *
 * Crew names ('Tzalah', 'Amsallem', etc. in the source) are replaced with
 * placeholders. Add representative rows here when fixing parser
 * regressions &mdash; this file is the parser's golden input.
 */

export const ELO_HEADER_LINES = [
  'Flights by Crew Member',
  'Date of Issue 14-04-2026',
  'ELO - REDACTED, REDACTED',
  '01-01-2026 - 31-03-2026',
  'Block Flight time Sectors',
  'Total 153:15 153:15 70',
  'C650 153:15 153:15 70',
  'FO 153:15 153:15 70',
];

export const ELO_FLIGHT_LINES = [
  '05-01-2026 C650 4X-CZB 4XCZB 01-2026/3 06:55 LLBG HECA 08:05 01:10 01:10 00:00 00:55 0 1 <FO> COMA 09:30 09:30 212 01:10',
  '05-01-2026 C650 4X-CZB 4XCZB 01-2026/3 14:15 HECA LLBG 15:30 01:15 01:15 00:00 01:05 0 1 FO COMA 09:30 09:30 212 01:15',
  '08-01-2026 C650 4X-CNA 4XCNA 01-2026/7 21:15 OMDW LLBG 01:05 03:50 03:50 00:00 03:40 0 1 FO COMB 1151 03:50',
  '10-01-2026 C650 4X-CZB 4XCZB 01-2026/6 19:15 LATI LLBG 21:35 02:20 02:20 00:00 02:07 0 1 FO COMB 921 02:20',
  '14-02-2026 C650 4X-CZB 4XCZB 02-2026/9 07:40 LLBG LBSF 10:35 02:55 02:55 00:00 02:45 0 1 FO COMB 06:25 06:25 842 02:55',
];

export const ELO_FOOTER_LINES = [
  '153:15153:15 00:00 140:54 0 190:10190:1047968153:15',
  'Position marked between < and > designates pilot flying',
  'Powered by TCPDF (www.tcpdf.org)',
];
