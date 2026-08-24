'use client';

import { useCallback, useState } from 'react';
import { extractText, type PdfDocument } from '@/lib/pdf/extract-text';
import { detectFormat } from '@/lib/parsers/detect';
import { log, redactFilename } from '@/lib/logger';
import type { FlightLeg, ParseWarning } from '@/types/flight';
import type { InputAdapter } from '@/lib/parsers/types';

/**
 * Snapshot of one successful PDF extraction. Held by the hook and
 * surfaced to the page so it can render the preview + export UI.
 */
export interface ExtractionState {
  fileName: string;
  adapter: InputAdapter;
  /** Auto-detect confidence (0..1). Zero when the user picked the adapter manually. */
  confidence: number;
  doc: PdfDocument;
  legs: FlightLeg[];
  warnings: ParseWarning[];
  /** Row indices selected for export. Sim rows start unselected. */
  selected: Set<number>;
}

/**
 * When format auto-detect can't pick an adapter we stash the parsed
 * document and ask the user to choose. `onPickAdapter` then re-uses
 * this document instead of re-extracting from the file.
 */
export interface ManualPickState {
  fileName: string;
  doc: PdfDocument;
}

/**
 * Name for the export file stem when a batch was converted. One file keeps
 * its own name so the download is recognisable; several become a count,
 * because concatenating names produces something no filesystem wants.
 */
function describeBatch(files: File[]): string {
  const first = files[0];
  if (!first) return 'logbook.pdf';
  return files.length === 1 ? first.name : `${files.length} reports.pdf`;
}

/**
 * Input bounds.
 *
 * Extraction and parsing are synchronous on the main thread, so an
 * unreasonable PDF does not fail — it freezes the tab with the spinner still
 * turning, which reads as a crash. These caps turn that into a sentence the
 * user can act on. They are far above any real flight-hours report: the
 * largest observed is single-digit MB and tens of pages.
 */
const MAX_BYTES = 25 * 1024 * 1024;
const MAX_PAGES = 200;

function formatMb(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Initial selection: every non-simulator row is checked. */
function defaultSelection(legs: FlightLeg[]): Set<number> {
  const out = new Set<number>();
  legs.forEach((leg, i) => {
    if (!leg.isSimulator) out.add(i);
  });
  return out;
}

/**
 * State + actions for the PDF → FlightLeg pipeline used by HomePage.
 *
 * Lifecycle:
 *   handleFiles(file) → extractText → detectFormat
 *     ├─ confident match → parse → setState
 *     └─ ambiguous       → setManualPick (user picks; onPickAdapter runs parse)
 *
 * All async work is logged via {@link log} for diagnostics; no telemetry
 * leaves the device.
 */
export function useFileExtraction() {
  const [state, setState] = useState<ExtractionState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [manualPick, setManualPick] = useState<ManualPickState | null>(null);

  /**
   * Extract and parse every dropped PDF, concatenating the results.
   *
   * The dropzone's input carries `multiple`, and pilots convert a stack of
   * monthly reports at once. This used to take `files[0]` and discard the
   * rest with no message at all — the user got one month's legs and no
   * reason to doubt the export was complete.
   *
   * Concatenation is safe because every FlightLeg carries its own date, so
   * legs from different reports need no reconciliation. If any single file
   * fails to auto-detect, the whole batch stops at the manual picker rather
   * than silently exporting a partial set.
   */
  const handleFiles = useCallback(async (files: File[]) => {
    setBusy(true);
    setError(null);
    try {
      const legs: FlightLeg[] = [];
      const warnings: ParseWarning[] = [];
      let firstDoc: PdfDocument | null = null;
      let adapter: InputAdapter | null = null;
      let confidence = 0;

      for (const file of files) {
        log.info('pdf.dropped', { file: redactFilename(file.name), sizeBytes: file.size });

        if (file.size > MAX_BYTES) {
          log.warn('pdf.rejected.too_large', { sizeBytes: file.size });
          throw new Error(
            `${file.name} is ${formatMb(file.size)}. The limit is ${formatMb(MAX_BYTES)} — ` +
              `flight-hours reports are normally well under that, so this is probably a scan. ` +
              `Export it as text from your operator's portal if you can.`,
          );
        }

        const doc = await extractText(await file.arrayBuffer(), file.name);
        log.info('pdf.extracted', { file: redactFilename(file.name), pages: doc.numPages });

        if (doc.numPages > MAX_PAGES) {
          log.warn('pdf.rejected.too_many_pages', { pages: doc.numPages });
          throw new Error(
            `${file.name} has ${doc.numPages} pages. The limit is ${MAX_PAGES}. ` +
              `Split it into shorter periods and convert them one at a time.`,
          );
        }

        const det = detectFormat(doc);
        if (!det.adapter) {
          log.warn('parser.detect.unsure', {
            file: redactFilename(file.name),
            topConfidence: det.confidence,
          });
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

        legs.push(...result.legs);
        // Warnings are located by row, so prefix the file once a batch can
        // span several — "row 12" is ambiguous across four reports.
        warnings.push(
          ...result.warnings.map((w) =>
            files.length > 1 ? { ...w, location: `${file.name} ${w.location}` } : w,
          ),
        );
        firstDoc ??= doc;
        adapter ??= det.adapter;
        confidence = confidence === 0 ? det.confidence : Math.min(confidence, det.confidence);
      }

      if (!firstDoc || !adapter) return;

      setState({
        fileName: describeBatch(files),
        adapter,
        confidence,
        // The debug pane inspects a single document; with a batch it shows
        // the first. Everything user-facing works off legs/warnings.
        doc: firstDoc,
        legs,
        warnings,
        selected: defaultSelection(legs),
      });
      setManualPick(null);
    } catch (err) {
      log.error('pdf.extract.failed', { file: redactFilename(files[0]?.name ?? '') }, err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  /**
   * Parse with an adapter the user chose by hand.
   *
   * This runs precisely when auto-detect already failed, so it is the least
   * confident path in the app and the one most likely to throw — which is
   * why it needs the same guard `handleFiles` has. Without it a parser
   * exception escaped into the ErrorBoundary and replaced the whole page,
   * instead of showing the inline error the other path produces.
   */
  const onPickAdapter = useCallback(
    (adapter: InputAdapter) => {
      if (!manualPick) return;
      try {
        const result = adapter.parse(manualPick.doc);
        log.info('parser.parse.done', {
          adapterId: adapter.id,
          confidence: 0,
          legCount: result.legs.length,
          warningCount: result.warnings.length,
        });
        setState({
          fileName: manualPick.fileName,
          adapter,
          confidence: 0,
          doc: manualPick.doc,
          legs: result.legs,
          warnings: result.warnings,
          selected: defaultSelection(result.legs),
        });
        setManualPick(null);
      } catch (err) {
        log.error('parser.parse.failed', { adapterId: adapter.id }, err);
        setError(err instanceof Error ? err.message : String(err));
      }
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

  return { state, error, busy, manualPick, handleFiles, onPickAdapter, toggle, toggleAll, reset };
}
