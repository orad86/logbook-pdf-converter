'use client';

import type { ReactNode } from 'react';
import type { FlightLeg, ParseWarning } from '@/types/flight';
import { IconAlert, cn } from './ui';

interface Props {
  formatLabel: string;
  confidence: number;
  legs: FlightLeg[];
  warnings: ParseWarning[];
}

function totalMinutes(legs: FlightLeg[]): number {
  return legs.reduce((acc, l) => {
    const [h, m] = l.totalTime.split(':').map(Number);
    if (Number.isFinite(h) && Number.isFinite(m)) return acc + h! * 60 + m!;
    return acc;
  }, 0);
}

function fmtHm(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

/**
 * One figure with its caption. The house signature pairing: `.plate-label`
 * above a mono tabular numeral — the same treatment a chart uses for an
 * annotation, and what the totals block at the foot of a paper logbook page
 * looks like.
 */
function Stat({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('space-y-1', className)}>
      <span className="plate-label block">{label}</span>
      <span className="block font-mono text-lg font-medium tabular-nums text-ink">{children}</span>
    </div>
  );
}

export default function ExtractionSummary({ formatLabel, confidence, legs, warnings }: Props) {
  const flights = legs.filter((l) => !l.isSimulator);
  const sims = legs.filter((l) => l.isSimulator);
  const dates = flights.map((l) => l.date).sort();
  const period = dates.length ? `${dates[0]} → ${dates[dates.length - 1]}` : '—';

  return (
    <section className="space-y-4 rounded-md border border-rule bg-paper-raised p-4 shadow-sm">
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="Flights">{flights.length}</Stat>
        {sims.length > 0 ? <Stat label="Sim sessions">{sims.length}</Stat> : null}
        <Stat label="Total block">{fmtHm(totalMinutes(flights))}</Stat>
        <Stat label="Period" className="col-span-2 sm:col-span-1">
          <span className="whitespace-nowrap text-sm">{period}</span>
        </Stat>
        <Stat label="Format" className="col-span-2 sm:col-span-1 lg:col-span-2">
          <span className="font-sans text-sm">
            {formatLabel}{' '}
            <span className="text-ink-2">({(confidence * 100).toFixed(0)}%)</span>
          </span>
        </Stat>
      </div>

      {warnings.length > 0 ? (
        <details className="border-t border-rule pt-3 text-sm">
          <summary className="flex cursor-pointer items-center gap-2 text-warn">
            <IconAlert className="size-4 shrink-0" />
            {warnings.length} warning{warnings.length === 1 ? '' : 's'}
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-ink-2">
            {warnings.slice(0, 25).map((w, i) => (
              <li key={i}>
                <span className="font-mono text-ink-3">{w.location}:</span> {w.message}
              </li>
            ))}
            {warnings.length > 25 ? (
              <li className="text-ink-3">&hellip;and {warnings.length - 25} more</li>
            ) : null}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
