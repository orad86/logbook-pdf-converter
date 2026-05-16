'use client';

import { useState } from 'react';
import PdfDropzone from './PdfDropzone';
import ExtractionSummary from './ExtractionSummary';
import FlightPreviewTable from './FlightPreviewTable';
import ExportMenu from './ExportMenu';
import DisclaimerModal from './DisclaimerModal';
import UpdateToast from './UpdateToast';
import DebugPane from './DebugPane';
import Footer from './Footer';
import LegalModal from './LegalModal';
import ErrorBoundary from './ErrorBoundary';
import Image from 'next/image';
import { inputAdapters } from '@/lib/parsers/registry';
import { useFileExtraction } from './home/useFileExtraction';

/** Returns true when the URL carries `?debug=1`. Read once on mount;
 *  toggling at runtime is intentional (avoid surprise re-renders). */
function isDebugMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('debug') === '1';
}

/**
 * Top-level page component. Renders the dropzone, the manual-format
 * picker fallback, the preview table, and the export menu — all driven
 * by {@link useFileExtraction}. Pure composition + layout; no parsing
 * logic lives here.
 */
interface HomePageProps {
  /** Markdown body of the Terms of Use, opened via the footer. */
  termsMd: string;
  /** Markdown body of the Privacy Notice, opened via the footer. */
  privacyMd: string;
}

export default function HomePage({ termsMd, privacyMd }: HomePageProps) {
  const { state, error, busy, manualPick, handleFiles, onPickAdapter, toggle, toggleAll, reset } =
    useFileExtraction();
  const [debug] = useState(isDebugMode);
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null);

  return (
    <main className="min-h-screen p-6 max-w-6xl mx-auto space-y-6">
      <DisclaimerModal />
      <UpdateToast />
      <ErrorBoundary>
        <header className="flex items-start gap-3">
          <Image src="/icon.svg" alt="" width={48} height={48} className="rounded-lg" />
          <div className="space-y-1">
            <h1 className="text-xl font-semibold leading-tight">Logbook PDF Converter</h1>
            <p className="text-sm opacity-70">
              Drop your operator&rsquo;s flight-hours PDF to convert it into a logbook-ready CSV. Your file never leaves
              this browser.
            </p>
          </div>
        </header>

        {state || manualPick ? (
          <div className="flex items-center justify-between">
            <p className="text-sm opacity-70">
              Showing results for <span className="font-medium">{state?.fileName ?? manualPick?.fileName}</span>.
            </p>
            <button
              type="button"
              onClick={reset}
              className="text-sm rounded border border-slate-600 hover:bg-slate-800 px-3 py-1"
            >
              Convert another PDF
            </button>
          </div>
        ) : (
          <PdfDropzone onFiles={handleFiles} disabled={busy} />
        )}

        {busy ? <p className="text-sm opacity-70">Parsing PDF…</p> : null}
        {error ? <p className="text-sm text-rose-300">Error: {error}</p> : null}

        {manualPick ? (
          <section className="rounded-lg border border-amber-700 bg-amber-900/10 p-4 text-sm space-y-3">
            <p>
              Couldn&rsquo;t auto-detect the format of <span className="font-medium">{manualPick.fileName}</span>. Pick
              a parser to try, or open a parser-request issue with a redacted sample.
            </p>
            <div className="flex flex-wrap gap-2">
              {inputAdapters.map((a) => (
                <button
                  key={a.id}
                  onClick={() => onPickAdapter(a)}
                  className="rounded border border-slate-600 hover:bg-slate-800 px-3 py-1"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {state ? (
          <>
            <ExtractionSummary
              fileName={state.fileName}
              formatLabel={state.adapter.label}
              confidence={state.confidence}
              legs={state.legs}
              warnings={state.warnings}
            />
            <FlightPreviewTable
              legs={state.legs}
              selected={state.selected}
              onToggle={toggle}
              onToggleAll={toggleAll}
            />
            <ExportMenu
              sourceFileName={state.fileName}
              legs={state.legs.filter((_, i) => state.selected.has(i))}
            />
            {debug ? <DebugPane doc={state.doc} legs={state.legs} warnings={state.warnings} /> : null}
          </>
        ) : null}

        <Footer onOpenLegal={setLegalDoc} />

        {legalDoc ? (
          <LegalModal
            title={legalDoc === 'terms' ? 'Terms of Use' : 'Privacy Notice'}
            body={legalDoc === 'terms' ? termsMd : privacyMd}
            onClose={() => setLegalDoc(null)}
          />
        ) : null}
      </ErrorBoundary>
    </main>
  );
}
