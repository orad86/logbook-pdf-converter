'use client';

import { useCallback, useState } from 'react';
import { extractText, type PdfDocument } from '@/lib/pdf/extract-text';
import { detectFormat } from '@/lib/parsers/detect';
import { log } from '@/lib/logger';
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
        selected: defaultSelection(result.legs),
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
        selected: defaultSelection(result.legs),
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

  return { state, error, busy, manualPick, handleFiles, onPickAdapter, toggle, toggleAll, reset };
}
