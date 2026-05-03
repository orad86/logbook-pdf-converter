'use client';

import { useState } from 'react';
import type { OutputAdapter } from '@/lib/export/types';
import {
  clearMapping,
  saveMapping,
  validateMapping,
  type ColumnMapping,
} from '@/lib/export/custom-mapping';
import { useModalA11y } from './useModalA11y';

interface Props {
  adapter: OutputAdapter;
  /** Current saved mapping for this adapter (parent owns it). */
  mapping: ColumnMapping;
  /** Persist + close. The parent updates its own state with the new value. */
  onSave: (next: ColumnMapping) => void;
  /** Reset this profile to the adapter's default mapping. */
  onResetToDefaults: () => void;
  /** Discard the draft and close. */
  onCancel: () => void;
}

export default function ColumnMapperModal({ adapter, mapping, onSave, onResetToDefaults, onCancel }: Props) {
  // Draft starts from the parent's saved mapping; user edits the draft.
  // On Save, parent persists; on Cancel, draft is discarded.
  const [draft, setDraft] = useState<ColumnMapping>(mapping);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useModalA11y(onCancel);

  const baseById = new Map(adapter.columns.map((c) => [c.id, c]));
  const order = draft.order.length ? draft.order : adapter.columns.map((c) => c.id);

  function move(idx: number, delta: number) {
    const next = [...order];
    const target = idx + delta;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target]!, next[idx]!];
    setDraft({ ...draft, order: next });
  }
  function setHidden(id: string, hidden: boolean) {
    setDraft({
      ...draft,
      overrides: { ...draft.overrides, [id]: { ...(draft.overrides[id] ?? { id }), id, hidden } },
    });
  }
  function setHeader(id: string, header: string) {
    const base = baseById.get(id)?.header;
    const next = { ...draft.overrides };
    if (header && header !== base) {
      next[id] = { ...(next[id] ?? { id }), id, header };
    } else {
      delete next[id];
    }
    setDraft({ ...draft, overrides: next });
  }
  function setOption<K extends keyof ColumnMapping['options']>(k: K, v: ColumnMapping['options'][K]) {
    setDraft({ ...draft, options: { ...draft.options, [k]: v } });
  }

  function save() {
    saveMapping(draft);
    onSave(draft);
  }
  function reset() {
    clearMapping(adapter.id);
    onResetToDefaults();
    onCancel();
  }
  function exportJson() {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${adapter.id}-mapping.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  function importJson(file: File) {
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      let raw: unknown;
      try {
        raw = JSON.parse(String(reader.result));
      } catch {
        setError('Could not parse mapping JSON.');
        return;
      }
      const parsed = validateMapping(raw);
      if (!parsed) {
        setError('Mapping JSON has the wrong shape.');
        return;
      }
      if (parsed.adapterId !== adapter.id) {
        setError(`Mapping is for ${parsed.adapterId}, not ${adapter.id}.`);
        return;
      }
      setDraft(parsed);
    };
    reader.readAsText(file);
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="column-mapper-title"
        className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-auto"
      >
        <header className="flex items-center justify-between p-4 border-b border-slate-800">
          <h2 id="column-mapper-title" className="font-medium">Customize columns &mdash; {adapter.label}</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-200" aria-label="Close">
            ×
          </button>
        </header>

        {error ? (
          <p role="alert" className="m-4 rounded border border-rose-700 bg-rose-900/20 px-3 py-2 text-sm text-rose-200">
            {error}
          </p>
        ) : null}

        <div className="p-4 space-y-4 text-sm">
          <fieldset className="grid grid-cols-2 gap-3">
            <label>
              <span className="block opacity-70 text-xs mb-1">Date format</span>
              <select
                value={draft.options.dateFormat ?? 'iso'}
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
                value={draft.options.timeFormat ?? 'hhmm'}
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
                value={draft.options.delimiter ?? ','}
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
                checked={draft.options.excludeSimulator ?? true}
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
                const ov = draft.overrides[id];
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
          <button onClick={onCancel} className="text-xs rounded border border-slate-600 hover:bg-slate-800 px-3 py-1">Cancel</button>
          <button onClick={save} className="text-xs rounded bg-sky-600 hover:bg-sky-500 px-3 py-1">Save</button>
        </footer>
      </div>
    </div>
  );
}
