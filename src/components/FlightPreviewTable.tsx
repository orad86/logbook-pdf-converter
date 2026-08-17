'use client';

import { useMemo } from 'react';
import { arrivalDate, type FlightLeg } from '@/types/flight';
import { Badge, cn } from './ui';

interface Props {
  /** All parsed legs, in source order. Sim rows are visually tinted. */
  legs: FlightLeg[];
  /** Indices of legs the user wants to include in the export. */
  selected: Set<number>;
  /** Flip one leg's selection. */
  onToggle: (idx: number) => void;
  /** Select / deselect every leg. */
  onToggleAll: (checked: boolean) => void;
}

/**
 * Read-only preview of every parsed leg with per-row include checkboxes.
 * Sim rows are visually distinguished and start un-checked by default
 * (see {@link useFileExtraction}); the user can still opt them in.
 *
 * Styled as the ruled logbook page this app exists to produce: sunk header
 * band with mono letterspaced column labels, hairline row rules, tabular
 * numerals throughout so times and durations line up down the column.
 */

/** Header cell. `text-ink-2`, not the house `text-ink-3` — see docs/DESIGN.md. */
function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={cn(
        'whitespace-nowrap px-3 py-2 text-start font-mono text-2xs font-medium uppercase tracking-caps text-ink-2',
        className,
      )}
    >
      {children}
    </th>
  );
}

export default function FlightPreviewTable({ legs, selected, onToggle, onToggleAll }: Props) {
  const allSelected = useMemo(
    () => legs.length > 0 && legs.every((_, i) => selected.has(i)),
    [legs, selected],
  );
  const noneSelected = selected.size === 0;
  const indeterminate = !allSelected && !noneSelected;

  return (
    // max-h is what makes `sticky top-0` on the thead do anything at all —
    // without a bounded scroll container the whole page scrolls instead and
    // the header simply leaves the viewport with its rows.
    <div className="max-h-[32rem] overflow-auto rounded-md border border-rule bg-paper-raised shadow-sm">
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-paper-sunk">
          <tr className="border-b border-rule-strong">
            <Th className="w-10">
              <input
                type="checkbox"
                aria-label="Include every flight"
                checked={allSelected}
                ref={(el) => {
                  if (el) el.indeterminate = indeterminate;
                }}
                onChange={(e) => onToggleAll(e.target.checked)}
                className="size-4 align-middle accent-[--accent-strong]"
              />
            </Th>
            <Th>Date</Th>
            <Th>From</Th>
            <Th>To</Th>
            <Th>Out</Th>
            <Th>In</Th>
            <Th>Total</Th>
            <Th>Type</Th>
            <Th>Reg</Th>
            <Th>Func</Th>
            <Th>PF</Th>
            <Th>PIC</Th>
            <Th>Sim</Th>
          </tr>
        </thead>
        <tbody>
          {legs.map((l, i) => {
            const sim = l.isSimulator;
            const included = selected.has(i);
            return (
              <tr
                key={i}
                className={cn(
                  'border-b border-rule transition-colors duration-[--dur-fast] last:border-0',
                  sim ? 'bg-warn-wash' : 'hover:bg-accent-wash',
                  // Excluded rows recede, but stay legible — this is the
                  // control the user reads to decide what to re-include.
                  included ? 'text-ink-2' : 'text-ink-3',
                )}
              >
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    aria-label={`Include the flight on ${l.date} from ${l.from} to ${l.to}`}
                    checked={included}
                    onChange={() => onToggle(i)}
                    className="size-4 align-middle accent-[--accent-strong]"
                  />
                </td>
                <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums">{l.date}</td>
                <td className="px-3 py-2 font-mono">{l.from}</td>
                <td className="whitespace-nowrap px-3 py-2 font-mono">
                  {l.to}
                  {/* The full arrival date, not a "+1" shorthand: an overnight
                      leg's date is the thing a pilot cross-checks against the
                      source PDF, and FlightPreviewTable.test.tsx asserts it is
                      real text rather than a tooltip. */}
                  {l.nextDayArrival ? (
                    <span className="ml-1 text-ink-3" title={`Arrival date ${arrivalDate(l)}`}>
                      ({arrivalDate(l)})
                    </span>
                  ) : null}
                </td>
                <td className="px-3 py-2 font-mono tabular-nums">{l.outUtc}</td>
                <td className="px-3 py-2 font-mono tabular-nums">{l.inUtc}</td>
                <td className="px-3 py-2 font-mono font-medium tabular-nums text-ink">
                  {l.totalTime}
                </td>
                <td className="px-3 py-2 font-mono">{l.aircraftType}</td>
                <td className="px-3 py-2 font-mono">{l.aircraftReg}</td>
                <td className="px-3 py-2">{l.pilotFunction}</td>
                <td className="px-3 py-2">{l.pilotFlying ? 'PF' : ''}</td>
                <td className="max-w-[14ch] truncate px-3 py-2" title={l.pic}>
                  {l.pic ?? ''}
                </td>
                <td className="px-3 py-2">{sim ? <Badge tone="warn">sim</Badge> : null}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
