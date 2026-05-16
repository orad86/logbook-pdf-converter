'use client';

import { useMemo } from 'react';
import { arrivalDate, type FlightLeg } from '@/types/flight';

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
 */
export default function FlightPreviewTable({ legs, selected, onToggle, onToggleAll }: Props) {
  const allSelected = useMemo(() => legs.length > 0 && legs.every((_, i) => selected.has(i)), [legs, selected]);
  const noneSelected = selected.size === 0;
  const indeterminate = !allSelected && !noneSelected;

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-700">
      <table className="w-full text-xs">
        <thead className="bg-slate-800 sticky top-0">
          <tr>
            <th className="p-2 text-left">
              <input
                type="checkbox"
                checked={allSelected}
                ref={(el) => {
                  if (el) el.indeterminate = indeterminate;
                }}
                onChange={(e) => onToggleAll(e.target.checked)}
              />
            </th>
            <th className="p-2 text-left">Date</th>
            <th className="p-2 text-left">From</th>
            <th className="p-2 text-left">To</th>
            <th className="p-2 text-left">Out</th>
            <th className="p-2 text-left">In</th>
            <th className="p-2 text-left">Total</th>
            <th className="p-2 text-left">Type</th>
            <th className="p-2 text-left">Reg</th>
            <th className="p-2 text-left">Func</th>
            <th className="p-2 text-left">PF</th>
            <th className="p-2 text-left">PIC</th>
            <th className="p-2 text-left">Sim</th>
          </tr>
        </thead>
        <tbody>
          {legs.map((l, i) => {
            const sim = l.isSimulator;
            return (
              <tr
                key={i}
                className={[
                  'border-t border-slate-800',
                  sim ? 'bg-amber-900/10 text-amber-200' : '',
                  selected.has(i) ? '' : 'opacity-50',
                ].join(' ')}
              >
                <td className="p-2">
                  <input type="checkbox" checked={selected.has(i)} onChange={() => onToggle(i)} />
                </td>
                <td className="p-2">{l.date}</td>
                <td className="p-2">{l.from}</td>
                <td className="p-2">
                  {l.to}
                  {l.nextDayArrival ? (
                    <span className="opacity-60 ml-1" title={`Arrival date ${arrivalDate(l)}`}>
                      ({arrivalDate(l)})
                    </span>
                  ) : null}
                </td>
                <td className="p-2">{l.outUtc}</td>
                <td className="p-2">{l.inUtc}</td>
                <td className="p-2 tabular-nums">{l.totalTime}</td>
                <td className="p-2">{l.aircraftType}</td>
                <td className="p-2">{l.aircraftReg}</td>
                <td className="p-2">{l.pilotFunction}</td>
                <td className="p-2">{l.pilotFlying ? 'PF' : ''}</td>
                <td className="p-2 max-w-[14ch] truncate" title={l.pic}>{l.pic ?? ''}</td>
                <td className="p-2">{sim ? 'sim' : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
