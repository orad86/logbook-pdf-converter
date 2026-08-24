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
import { Wordmark } from './brand/Logo';
import { Button, Spinner, IconAlert } from './ui';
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
    // viewport-fit=cover (see layout.tsx) lets the layout extend into the
    // notch and home-indicator zones, so the vertical padding has to claw
    // itself back out. The insets resolve to 0 in a browser tab, so the
    // `max()` floor is what applies everywhere except an installed PWA and
    // the Capacitor shell. Horizontal insets are only non-zero in landscape
    // on a notched iPhone, which Info.plist does not permit, so px stays plain.
    // flex-col + `mt-auto` on the footer, rather than a plain block: before a
    // PDF is dropped the page is barely a third of a phone screen, which left
    // the footer floating in the middle of the viewport with paper below it.
    // Now the empty state fills the screen and the footer sits at the bottom.
    // With results loaded the content overflows and mt-auto does nothing.
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-6 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
      <DisclaimerModal />
      <UpdateToast />
      <ErrorBoundary>
        <header className="space-y-3 pt-2">
          <Wordmark titleAs="h1" />
          <p className="max-w-prose text-sm text-ink-2">
            Drop your operator&rsquo;s flight-hours PDF to convert it into a logbook-ready CSV. Your
            file never leaves this browser.
          </p>
        </header>

        {state || manualPick ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
            <p className="font-mono text-xs text-ink-2">
              {state?.fileName ?? manualPick?.fileName}
            </p>
            <Button size="sm" onClick={reset}>
              Convert another PDF
            </Button>
          </div>
        ) : (
          <PdfDropzone onFiles={handleFiles} disabled={busy} />
        )}

        {busy ? (
          <p className="flex items-center gap-2.5 text-sm text-ink-2">
            <Spinner label="Parsing PDF" />
            Parsing PDF&hellip;
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-danger/30 bg-danger-wash px-4 py-3 text-sm text-danger"
          >
            <IconAlert className="mt-0.5 size-4 shrink-0" />
            <span>Error: {error}</span>
          </p>
        ) : null}

        {manualPick ? (
          <section className="space-y-3 rounded-md border border-warn/30 bg-warn-wash p-4 text-sm">
            <p className="flex items-start gap-2.5 text-ink">
              <IconAlert className="mt-0.5 size-4 shrink-0 text-warn" />
              <span>
                Couldn&rsquo;t auto-detect the format of{' '}
                <span className="font-medium">{manualPick.fileName}</span>. Pick a parser to try, or
                open a parser-request issue with a redacted sample.
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {inputAdapters.map((a) => (
                <Button key={a.id} size="sm" onClick={() => onPickAdapter(a)}>
                  {a.label}
                </Button>
              ))}
            </div>
          </section>
        ) : null}

        {state ? (
          <>
            <ExtractionSummary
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

        <Footer onOpenLegal={setLegalDoc} className="mt-auto" />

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
