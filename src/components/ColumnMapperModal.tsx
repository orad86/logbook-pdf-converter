'use client';

import { useEffect, useState } from 'react';
import type { OutputAdapter } from '@/lib/export/types';
import {
  clearMapping,
  defaultMappingFor,
  loadMapping,
  saveMapping,
  type ColumnMapping,
} from '@/lib/export/custom-mapping';

interface Props {
  adapter: OutputAdapter;
  onClose: () => void;
}

export default function ColumnMapperModal({ adapter, onClose }: Props) {
  const [mapping, setMapping] = useState<ColumnMapping>(() => loadMapping(adapter.id) ?? defaultMappingFor(adapter));

  // Reset when the adapter changes underneath us.
  useEffect(() => {
    setMapping(loadMapping(adapter.id) ?? defaultMappingFor(adapter));
  }, [adapter]);

  const baseById = new Map(adapter.columns.map((c) => [c.id, c]));
  const order = mapping.order.length ? mapping.order : adapter.columns.map((c) => c.id);

  function move(idx: number, delta: number) {
    const next = [...order];
    const target = idx + delta;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target]!, next[idx]!];
    setMapping({ ...mapping, order: next });
  }
  function setHidden(id: string, hidden: boolean) {
    setMapping({
      ...mapping,
      overrides: { ...mapping.overrides, [id]: { ...(mapping.overrides[id] ?? { id }), id, hidden } },
    });
  }
  function setHeader(id: string, header: string) {
    const base = baseById.get(id)?.header;
    const next = { ...mapping.overrides };
    if (header && header !== base) {
      next[id] = { ...(next[id] ?? { id }), id, header };
    } else {
      delete next[id];
    }
    setMapping({ ...mapping, overrides: next });
  }
  function setOption<K extends keyof ColumnMapping['options']>(k: K, v: ColumnMapping['options'][K]) {
    setMapping({ ...mapping, options: { ...mapping.options, [k]: v } });
  }

  function save() {
    saveMapping(mapping);
    onClose();
  }
  function reset() {
    clearMapping(adapter.id);
    setMapping(defaultMappingFor(adapter));
  }
  function exportJson() {
    const blob = new Blob([JSON.stringify(mapping, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${adapter.id}-mapping.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  function importJson(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ColumnMapping;
        if (parsed.adapterId !== adapter.id) {
          alert(`Mapping is for ${parsed.adapterId}, not ${adapter.id}.`);
          return;
        }
        setMapping(parsed);
      } catch {
        alert('Could not parse mapping JSON.');
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-auto">
        <header className="flex items-center justify-between p-4 border-b border-slate-800">
          <h2 className="font-medium">Customize columns &mdash; {adapter.label}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200" aria-label="Close">
            ×
          </button>
        </header>

        <div className="p-4 space-y-4 text-sm">
          <fieldset className="grid grid-cols-2 gap-3">
            <label>
              <span className="block opacity-70 text-xs mb-1">Date format</span>
              <select
                value={mapping.options.dateFormat ?? 'iso'}
                onChange={(e) => setOption('dateFormat', e.target.value as 'iso' | 'us' | 'eu')}
                className="bg-slate-800 border border-slate-600 rounded px-2 py-1 w-full"
              >
                <option value="iso">ISO (YYYY-MM-DD)</option>
                <option value="us">US (MM/DD/YYYY)</option>
                <option value="eu">EU (DD/MM/YYYY)</option>
              </select>
            </label>
            <label>
              <span className="block opacity-70 text-xs mb-1">Time format</span>
              <select
                value={mapping.options.timeFormat ?? 'hhmm'}
                onChange={(e) => setOption('timeFormat', e.target.value as 'hhmm' | 'decimal')}
                className="bg-slate-800 border border-slate-600 rounded px-2 py-1 w-full"
              >
                <option value="hhmm">HH:mm</option>
                <option value="decimal">Decimal hours</option>
              </select>
            </label>
            <label>
              <span className="block opacity-70 text-xs mb-1">Delimiter</span>
              <select
                value={mapping.options.delimiter ?? ','}
                onChange={(e) => setOption('delimiter', e.target.value as ',' | ';' | '\t')}
                className="bg-slate-800 border border-slate-600 rounded px-2 py-1 w-full"
              >
                <option value=",">Comma</option>
                <option value=";">Semicolon</option>
                <option value={'\t'}>Tab</option>
              </select>
            </label>
            <label className="flex items-center gap-2 pt-5">
              <input
                type="checkbox"
                checked={mapping.options.excludeSimulator ?? true}
                onChange={(e) => setOption('excludeSimulator', e.target.checked)}
              />
              <span>Exclude simulator rows</span>
            </label>
          </fieldset>

          <div>
            <h3 className="font-medium mb-2">Columns</h3>
            <ul className="divide-y divide-slate-800 border border-slate-800 rounded">
              {order.map((id, idx) => {
                const base = baseById.get(id);
                if (!base) return null;
                const ov = mapping.overrides[id];
                const hidden = ov?.hidden ?? false;
                return (
                  <li key={id} className="flex items-center gap-2 p-2">
                    <input
                      type="checkbox"
                      checked={!hidden}
                      onChange={(e) => setHidden(id, !e.target.checked)}
                      title="Show / hide column"
                    />
                    <input
                      type="text"
                      value={ov?.header ?? base.header}
                      onChange={(e) => setHeader(id, e.target.value)}
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-1 flex-1 text-xs"
                    />
                    <span className="opacity-50 text-xs w-32 truncate" title={id}>{id}</span>
                    <button onClick={() => move(idx, -1)} disabled={idx === 0} className="px-2 py-1 disabled:opacity-30">↑</button>
                    <button onClick={() => move(idx, 1)} disabled={idx === order.length - 1} className="px-2 py-1 disabled:opacity-30">↓</button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <footer className="flex flex-wrap items-center gap-2 p-4 border-t border-slate-800">
          <button onClick={reset} className="text-xs text-rose-300 hover:text-rose-200 mr-auto">Reset to defaults</button>
          <button onClick={exportJson} className="text-xs rounded border border-slate-600 hover:bg-slate-800 px-3 py-1">Export mapping…</button>
          <label className="text-xs rounded border border-slate-600 hover:bg-slate-800 px-3 py-1 cursor-pointer">
            Import mapping…
            <input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          </label>
          <button onClick={save} className="text-xs rounded bg-sky-600 hover:bg-sky-500 px-3 py-1">Save</button>
        </footer>
      </div>
    </div>
  );
}
