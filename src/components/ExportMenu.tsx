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

interface Props {
  /** Legs already filtered to the user's selection. */
  legs: FlightLeg[];
  /** PDF filename, used as the stem for the downloaded CSV/JSON. */
  sourceFileName: string;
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

  const adapter = outputAdapters.find((a) => a.id === adapterId)!;
  const mapping = mappings[adapterId] ?? defaultMappingFor(adapter);

  function download() {
    const final = applyMapping(adapter, mapping);
    const blob = final.format(legs);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stem = sourceFileName.replace(/\.pdf$/i, '');
    a.href = url;
    a.download = `${stem}.${adapter.fileExtension}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-700 p-3">
      <label className="text-sm">
        <span className="opacity-60 mr-2">Export as</span>
        <select
          value={adapterId}
          onChange={(e) => setAdapterId(e.target.value)}
          className="bg-slate-800 border border-slate-600 rounded px-2 py-1"
        >
          {outputAdapters.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="text-sm rounded border border-slate-600 hover:bg-slate-800 px-3 py-1"
      >
        Customize columns…
      </button>
      <button
        type="button"
        onClick={download}
        disabled={legs.length === 0}
        className="text-sm rounded bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:cursor-not-allowed px-3 py-1 ml-auto"
      >
        Download {adapter.fileExtension.toUpperCase()} ({legs.length} rows)
      </button>
      {showModal ? (
        <ColumnMapperModal
          adapter={adapter}
          mapping={mapping}
          onSave={(next) => {
            setMappings((prev) => ({ ...prev, [next.adapterId]: next }));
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
