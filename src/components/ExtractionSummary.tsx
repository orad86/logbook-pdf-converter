'use client';

import type { FlightLeg, ParseWarning } from '@/types/flight';

interface Props {
  fileName: string;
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

export default function ExtractionSummary({ fileName, formatLabel, confidence, legs, warnings }: Props) {
  const flights = legs.filter((l) => !l.isSimulator);
  const sims = legs.filter((l) => l.isSimulator);
  const dates = flights.map((l) => l.date).sort();
  const period = dates.length ? `${dates[0]} → ${dates[dates.length - 1]}` : '—';

  return (
    <section className="rounded-lg border border-slate-700 p-4 space-y-2 text-sm">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <div>
          <span className="opacity-60">File: </span>
          <span className="font-medium">{fileName}</span>
        </div>
        <div>
          <span className="opacity-60">Format: </span>
          <span className="font-medium">{formatLabel}</span>
          <span className="opacity-60"> ({(confidence * 100).toFixed(0)}%)</span>
        </div>
        <div>
          <span className="opacity-60">Flights: </span>
          <span className="font-medium">{flights.length}</span>
        </div>
        {sims.length > 0 ? (
          <div>
            <span className="opacity-60">Sim sessions: </span>
            <span className="font-medium">{sims.length}</span>
          </div>
        ) : null}
        <div>
          <span className="opacity-60">Total block: </span>
          <span className="font-medium">{fmtHm(totalMinutes(flights))}</span>
        </div>
        <div>
          <span className="opacity-60">Period: </span>
          <span className="font-medium">{period}</span>
        </div>
      </div>
      {warnings.length > 0 ? (
        <details className="text-amber-300">
          <summary className="cursor-pointer">{warnings.length} warning{warnings.length === 1 ? '' : 's'}</summary>
          <ul className="mt-2 space-y-1 text-xs">
            {warnings.slice(0, 25).map((w, i) => (
              <li key={i}>
                <span className="opacity-70">{w.location}:</span> {w.message}
              </li>
            ))}
            {warnings.length > 25 ? <li className="opacity-70">…and {warnings.length - 25} more</li> : null}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
