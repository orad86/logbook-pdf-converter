/**
 * Redacted Challenge Group B744 row text fixtures.
 *
 * These are post-bucketed row strings as the parser sees them after
 * `extract-text.bucketRows()` joins each row left-to-right. Crew names
 * are redacted ('PILOTA, FIRSTA', 'PILOTB, FIRSTB', ...) so the fixture is safe to
 * commit publicly.
 *
 * Each entry mirrors a real row from a Challenge Group PDF used during
 * parser development. Add new representative rows here when fixing a
 * regression &mdash; this file is the parser's golden input.
 */

export const CHALLENGE_HEADER_LINES = [
  'Challenge Group',
  'Challenge Accepted',
  'PILOT LOGBOOK',
  'Report Date 30APR2026 09:08 Crew XXX Period 05OCT2025 - 29APR2026',
  'REDACTED, REDACTED Licence 0000',
  'Date Departure Arrival Aircraft Multi- Pilot Time Name PIC Landings Operational C. T. Pilot Function Time Synthetic Training Dev. Ses. Remarks and endorsements LVIS',
];

export const CHALLENGE_FLIGHT_LINES = [
  '05OCT2025 TLV 20:53 LGG 02:22 + 74F 4X-ICA 5:29 PILOTA, FIRSTA 1 0 0:00 5:29',
  '06OCT2025 LGG 05:32 TLV 09:51 74F 4X-ICA 4:19 PILOTB, FIRSTB 0 0 0:00 4:19',
  '31OCT2025 TLV 14:00 JFK 02:14 + 74F 4X-ICK 12:14 PILOTC, FIRSTC 0 0 0:00 12:14',
  '01NOV2025 JFK 18:02 TLV 04:47 + 74F 4X-ICK 10:45 PILOTC, FIRSTC 1 0 0:00 10:45',
  '03NOV2025 TLV 03:56 LCA 05:42 74F 4X-ICK 1:46 PILOTB, FIRSTB 1 0 0:00 1:46',
  '10DEC2025 LGG 09:41 ZRH 11:29 74F 4X-ICA 1:48 PILOTE, FIRSTE 1 0 1:48 1:48',
  '20DEC2025 TLV 17:24 JFK 05:50 + 74F 4X-ICK 12:26 PILOTE, FIRSTE 1 0 0:00 12:26',
  '17APR2026 HKG 02:17 TLV 14:28 74F 4X-ICA 12:11 PILOTF, FIRSTF 0 0 0:00 12:11',
  '29APR2026 VTM 06:03 TLV 07:10 74F 4X-ICK PILOTG, FIRSTG 0 0',
];

export const CHALLENGE_SIM_LINES = [
  '14/10/25 B744 4:00',
  '15/10/25 B744 4:00',
  '10/02/26 B744 4:00',
  '11/02/26 B744 4:00',
];

export const CHALLENGE_FOOTER_LINES = [
  'subtotal / 74F 422:35',
  'GRAND TOTAL 36 0 15:51 422:35 24:00',
];
