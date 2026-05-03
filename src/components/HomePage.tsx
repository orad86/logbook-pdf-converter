'use client';

import { useCallback, useState } from 'react';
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
import { extractText, type PdfDocument } from '@/lib/pdf/extract-text';
import { detectFormat } from '@/lib/parsers/detect';
import { inputAdapters } from '@/lib/parsers/registry';
import { log } from '@/lib/logger';
import type { FlightLeg, ParseWarning } from '@/types/flight';
import type { InputAdapter } from '@/lib/parsers/types';

interface ExtractionState {
  fileName: string;
  adapter: InputAdapter;
  confidence: number;
  doc: PdfDocument;
  legs: FlightLeg[];
  warnings: ParseWarning[];
  selected: Set<number>;
}

/** Lazy-init: read ?debug=1 from URL once on mount. Production-only
 *  visibility, no telemetry. */
function isDebugMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('debug') === '1';
}

interface HomePageProps {
  termsMd: string;
  privacyMd: string;
}

export default function HomePage({ termsMd, privacyMd }: HomePageProps) {
  const [state, setState] = useState<ExtractionState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [manualPick, setManualPick] = useState<{ fileName: string; doc: PdfDocument } | null>(null);
  const [debug] = useState(isDebugMode);
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null);

  const handleFiles = useCallback(async (files: File[]) => {
    setBusy(true);
    setError(null);
    try {
      const file = files[0]!;
      log.info('pdf.dropped', { fileName: file.name, sizeBytes: file.size });
      const doc = await extractText(await file.arrayBuffer(), file.name);
      log.info('pdf.extracted', { fileName: file.name, pages: doc.numPages });
      const det = detectFormat(doc);
      if (!det.adapter) {
        log.warn('parser.detect.unsure', { fileName: file.name, topConfidence: det.confidence });
        setManualPick({ fileName: file.name, doc });
        setState(null);
        return;
      }
      const result = det.adapter.parse(doc);
      log.info('parser.parse.done', {
        adapterId: det.adapter.id,
        confidence: det.confidence,
        legCount: result.legs.length,
        warningCount: result.warnings.length,
      });
      for (const w of result.warnings) {
        log.warn('parser.warning', { location: w.location, message: w.message });
      }
      setState({
        fileName: file.name,
        adapter: det.adapter,
        confidence: det.confidence,
        doc,
        legs: result.legs,
        warnings: result.warnings,
        selected: new Set(result.legs.map((l, i) => (l.isSimulator ? -1 : i)).filter((i) => i >= 0)),
      });
      setManualPick(null);
    } catch (err) {
      log.error('pdf.extract.failed', { fileName: files[0]?.name ?? '' }, err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const onPickAdapter = useCallback(
    (adapter: InputAdapter) => {
      if (!manualPick) return;
      const result = adapter.parse(manualPick.doc);
      setState({
        fileName: manualPick.fileName,
        adapter,
        confidence: 0,
        doc: manualPick.doc,
        legs: result.legs,
        warnings: result.warnings,
        selected: new Set(result.legs.map((l, i) => (l.isSimulator ? -1 : i)).filter((i) => i >= 0)),
      });
      setManualPick(null);
    },
    [manualPick],
  );

  const toggle = useCallback((idx: number) => {
    setState((s) => {
      if (!s) return s;
      const next = new Set(s.selected);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return { ...s, selected: next };
    });
  }, []);
  const toggleAll = useCallback((checked: boolean) => {
    setState((s) => {
      if (!s) return s;
      const next = checked ? new Set(s.legs.map((_, i) => i)) : new Set<number>();
      return { ...s, selected: next };
    });
  }, []);

  const reset = useCallback(() => {
    setState(null);
    setManualPick(null);
    setError(null);
  }, []);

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
