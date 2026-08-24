'use client';

import { useState } from 'react';
import type { FlightLeg } from '@/types/flight';
import { outputAdapters } from '@/lib/export/registry';
import {
  applyMapping,
  defaultMappingFor,
  loadMapping,
  type ColumnMapping,
} from '@/lib/export/custom-mapping';
import ColumnMapperModal from './ColumnMapperModal';
import { Button, Select, IconDownload } from './ui';

interface Props {
  /** Legs already filtered to the user's selection. */
  legs: FlightLeg[];
  /** PDF filename, used as the stem for the downloaded CSV/JSON. */
  sourceFileName: string;
}

/** True when the page is running inside a Capacitor native shell
 *  (iOS/Android WKWebView). Detected via the global Capacitor injects;
 *  no `@capacitor/core` import — the global is enough and keeps this a
 *  zero-dependency check on the web build. */
function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return cap?.isNativePlatform?.() === true;
}

/** Initial state: every adapter's persisted mapping (or its default).
 *  Reading once at first render avoids the React-19 forbidden pattern
 *  of synchronising prop-derived state via useEffect. */
function buildInitialMappings(): Record<string, ColumnMapping> {
  const out: Record<string, ColumnMapping> = {};
  for (const a of outputAdapters) {
    out[a.id] = loadMapping(a.id) ?? defaultMappingFor(a);
  }
  return out;
}

/**
 * Bottom-of-page export controls: profile picker, "Customize columns…"
 * button (opens the {@link ColumnMapperModal}), and the download button
 * that materialises a Blob and triggers a save dialog. All work is
 * client-side — no upload happens.
 */
export default function ExportMenu({ legs, sourceFileName }: Props) {
  const [adapterId, setAdapterId] = useState<string>(outputAdapters[0]!.id);
  // One source of truth for every profile's mapping. The modal calls
  // onSave with a new mapping, we update this record + persist. Closes
  // review M3 (modal saves now reflect immediately in the parent's
  // download flow without a remount).
  const [mappings, setMappings] = useState<Record<string, ColumnMapping>>(buildInitialMappings);
  const [showModal, setShowModal] = useState(false);
  // Set when the browser refused to persist a mapping. The mapping still
  // applies to this download; saying nothing would be a silent lie.
  const [notPersisted, setNotPersisted] = useState(false);

  const adapter = outputAdapters.find((a) => a.id === adapterId)!;
  const mapping = mappings[adapterId] ?? defaultMappingFor(adapter);

  function download() {
    const final = applyMapping(adapter, mapping);
    const blob = final.format(legs);
    const stem = sourceFileName.replace(/\.pdf$/i, '');
    const filename = `${stem}.${adapter.fileExtension}`;

    // iOS WKWebView (the Capacitor runtime) ignores anchor[download] and
    // refuses to navigate to programmatic blob: URLs, so the browser flow
    // below is a silent no-op there. The native share sheet — reached via
    // navigator.share({ files }) since iOS 15.4 — is the only reliable way
    // to hand the file off (Save to Files, Mail, AirDrop, …). Closes #87.
    if (isCapacitorNative()) {
      const file = new File([blob], filename, { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) {
        void navigator.share({ files: [file], title: filename }).catch(() => {
          // User cancelled the share sheet — nothing to do.
        });
        return;
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="flex flex-wrap items-end gap-3 rounded-md border border-rule bg-paper-raised p-4 shadow-sm">
      <label className="text-sm">
        <span className="plate-label mb-1.5 block">Export as</span>
        <Select
          value={adapterId}
          onChange={(e) => setAdapterId(e.target.value)}
          className="w-auto min-w-52"
        >
          {outputAdapters.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </Select>
      </label>
      <Button onClick={() => setShowModal(true)}>Customize columns&hellip;</Button>
      <Button
        variant="primary"
        onClick={download}
        disabled={legs.length === 0}
        iconStart={<IconDownload className="size-4" />}
        className="ml-auto"
      >
        Download {adapter.fileExtension.toUpperCase()} ({legs.length} rows)
      </Button>
      {notPersisted ? (
        <p role="status" className="basis-full text-xs text-warn">
          These columns apply to this download, but your browser blocked local
          storage so they won&rsquo;t be remembered next time.
        </p>
      ) : null}
      {showModal ? (
        <ColumnMapperModal
          adapter={adapter}
          mapping={mapping}
          onSave={(next, persisted) => {
            setMappings((prev) => ({ ...prev, [next.adapterId]: next }));
            setNotPersisted(!persisted);
            setShowModal(false);
          }}
          onResetToDefaults={() => {
            const fresh = defaultMappingFor(adapter);
            setMappings((prev) => ({ ...prev, [adapter.id]: fresh }));
          }}
          onCancel={() => setShowModal(false)}
        />
      ) : null}
    </section>
  );
}
