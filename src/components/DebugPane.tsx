'use client';

import { useEffect, useState } from 'react';
import type { PdfDocument } from '@/lib/pdf/extract-text';
import type { FlightLeg, ParseWarning } from '@/types/flight';
import { __internal } from '@/lib/parsers/generic-logbook';
import { log, redactFilename, type LogEntry } from '@/lib/logger';

interface Props {
  doc: PdfDocument;
  legs: FlightLeg[];
  warnings: ParseWarning[];
}

type Tab = 'rows' | 'classify' | 'warnings' | 'legs' | 'log';

/**
 * Debug pane for diagnosing why a PDF didn't parse correctly, and for
 * giving users a copy-pastable diagnostics blob to attach to a GitHub
 * issue. Pure local. No upload, no telemetry. Triggered by `?debug=1`
 * in the URL — see HomePage.
 */
export default function DebugPane({ doc, legs, warnings }: Props) {
  const [tab, setTab] = useState<Tab>('rows');
  const [logEntries, setLogEntries] = useState<LogEntry[]>(() => log.entries());
  const [copied, setCopied] = useState(false);

  // Live-subscribe to log changes so the pane refreshes as the user
  // interacts with the rest of the app.
  useEffect(() => log.subscribe(() => setLogEntries(log.entries())), []);

  const lines = __internal.rowsAsText(doc);
  const classifications = lines.map((line, idx) => ({
    idx,
    line,
    classify: __internal.classifyTokens(line),
  }));

  function copyDiagnostics() {
    const md = [
      '## Diagnostics',
      '',
      // Redacted: this blob is built for pasting into a public issue.
      `- file: ${redactFilename(doc.fileName)}`,
      `- pages: ${doc.numPages}`,
      `- legs extracted: ${legs.length}`,
      `- parse warnings: ${warnings.length}`,
      `- log entries: ${logEntries.length}`,
      '',
      '### Log',
      log.toMarkdown(),
      '',
      '### Parse warnings',
      warnings.length === 0
        ? '_(none)_'
        : '```\n' + warnings.map((w) => `${w.location}: ${w.message}`).join('\n') + '\n```',
    ].join('\n');
    navigator.clipboard.writeText(md).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => {
        // Older browsers / insecure contexts: navigator.clipboard may
        // be undefined. Fall back to nothing — the user can still
        // copy the panes manually.
      },
    );
  }

  return (
    <details className="rounded-md border border-rule bg-paper-raised p-3 text-xs shadow-sm">
      <summary className="cursor-pointer font-medium text-ink">
        Debug pane &nbsp;
        <span className="text-ink-2">
          ({lines.length} rows, {legs.length} legs, {warnings.length} warnings, {logEntries.length} log entries)
        </span>
      </summary>
      <div className="mt-3 space-y-3">
        <nav className="flex flex-wrap items-center gap-2 text-xs">
          {(['rows', 'classify', 'warnings', 'legs', 'log'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-sm border px-2 py-1 font-mono text-2xs uppercase tracking-caps ${tab === t ? 'border-accent/30 bg-accent-wash text-accent-text' : 'border-rule text-ink-2 hover:border-rule-strong'}`}
            >
              {t}
            </button>
          ))}
          <button
            type="button"
            onClick={copyDiagnostics}
            className="ml-auto rounded-sm border border-rule px-2 py-1 text-ink-2 hover:border-rule-strong"
            title="Copy a markdown blob with the log + warnings to your clipboard"
          >
            {copied ? 'Copied' : 'Copy diagnostics'}
          </button>
        </nav>
        {tab === 'rows' ? (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-sm border border-rule bg-paper-sunk p-2 font-mono text-ink-2">
            {lines.map((line, idx) => `${String(idx).padStart(3, ' ')}  ${line}`).join('\n')}
          </pre>
        ) : null}
        {tab === 'classify' ? (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-sm border border-rule bg-paper-sunk p-2 font-mono text-ink-2">
            {classifications
              .map(({ idx, line, classify }) => {
                const summary = `dateIdx=${classify.dateIdx} airports=[${classify.airportIdx.join(',')}] times=[${classify.timeIdx.join(',')}] reg=${classify.regIdx} pf=${classify.pfIdx} plain=${classify.plainFuncIdx}`;
                return `${String(idx).padStart(3, ' ')}  ${line}\n     ${summary}`;
              })
              .join('\n\n')}
          </pre>
        ) : null}
        {tab === 'warnings' ? (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-sm border border-rule bg-paper-sunk p-2 font-mono text-ink-2">
            {warnings.length === 0
              ? '(no warnings)'
              : warnings.map((w) => `${w.location}: ${w.message}`).join('\n')}
          </pre>
        ) : null}
        {tab === 'legs' ? (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-sm border border-rule bg-paper-sunk p-2 font-mono text-ink-2">
            {JSON.stringify(legs, null, 2)}
          </pre>
        ) : null}
        {tab === 'log' ? (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-sm border border-rule bg-paper-sunk p-2 font-mono text-ink-2">
            {logEntries.length === 0
              ? '(no log entries)'
              : logEntries
                  .map((e) => {
                    const fields = e.fields ? ` ${JSON.stringify(e.fields)}` : '';
                    const error = e.errorMessage ? `\n     ${e.errorMessage}` : '';
                    return `${e.iso} [${e.level.toUpperCase()}] ${e.event}${fields}${error}`;
                  })
                  .join('\n')}
          </pre>
        ) : null}
      </div>
    </details>
  );
}
