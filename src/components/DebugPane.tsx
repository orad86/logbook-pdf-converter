'use client';

import { useState } from 'react';
import type { PdfDocument } from '@/lib/pdf/extract-text';
import type { FlightLeg, ParseWarning } from '@/types/flight';
import { __internal } from '@/lib/parsers/generic-logbook';

interface Props {
  doc: PdfDocument;
  legs: FlightLeg[];
  warnings: ParseWarning[];
}

/**
 * Debug pane for diagnosing why a PDF didn't parse correctly.
 *
 * Shows raw bucketed row text, per-row token classification, and the
 * parse warnings — everything the maintainer needs to reproduce a
 * 'this PDF didn't work' report without ever seeing the PDF.
 *
 * Pure local. No upload, no telemetry. Triggered by `?debug=1` in
 * the URL — see HomePage.
 */
export default function DebugPane({ doc, legs, warnings }: Props) {
  const [tab, setTab] = useState<'rows' | 'classify' | 'warnings' | 'legs'>('rows');
  const lines = __internal.rowsAsText(doc);
  const classifications = lines.map((line, idx) => ({
    idx,
    line,
    classify: __internal.classifyTokens(line),
  }));

  return (
    <details className="rounded-lg border border-slate-700 p-3 text-xs">
      <summary className="cursor-pointer font-medium">
        Debug pane &nbsp;<span className="opacity-60">({lines.length} rows, {legs.length} legs, {warnings.length} warnings)</span>
      </summary>
      <div className="mt-3 space-y-3">
        <nav className="flex gap-2 text-xs">
          {(['rows', 'classify', 'warnings', 'legs'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-2 py-1 rounded border ${tab === t ? 'border-sky-500 bg-sky-900/30' : 'border-slate-700 hover:border-slate-500'}`}
            >
              {t}
            </button>
          ))}
        </nav>
        {tab === 'rows' ? (
          <pre className="bg-slate-950 border border-slate-800 rounded p-2 overflow-auto max-h-96 whitespace-pre-wrap font-mono">
            {lines.map((line, idx) => `${String(idx).padStart(3, ' ')}  ${line}`).join('\n')}
          </pre>
        ) : null}
        {tab === 'classify' ? (
          <pre className="bg-slate-950 border border-slate-800 rounded p-2 overflow-auto max-h-96 whitespace-pre-wrap font-mono">
            {classifications
              .map(({ idx, line, classify }) => {
                const summary = `dateIdx=${classify.dateIdx} airports=[${classify.airportIdx.join(',')}] times=[${classify.timeIdx.join(',')}] reg=${classify.regIdx} pf=${classify.pfIdx} plain=${classify.plainFuncIdx}`;
                return `${String(idx).padStart(3, ' ')}  ${line}\n     ${summary}`;
              })
              .join('\n\n')}
          </pre>
        ) : null}
        {tab === 'warnings' ? (
          <pre className="bg-slate-950 border border-slate-800 rounded p-2 overflow-auto max-h-96 whitespace-pre-wrap font-mono">
            {warnings.length === 0
              ? '(no warnings)'
              : warnings.map((w) => `${w.location}: ${w.message}`).join('\n')}
          </pre>
        ) : null}
        {tab === 'legs' ? (
          <pre className="bg-slate-950 border border-slate-800 rounded p-2 overflow-auto max-h-96 whitespace-pre-wrap font-mono">
            {JSON.stringify(legs, null, 2)}
          </pre>
        ) : null}
      </div>
    </details>
  );
}
