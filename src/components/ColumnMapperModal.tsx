'use client';

import { useState } from 'react';
import type { OutputAdapter } from '@/lib/export/types';
import {
  clearMapping,
  saveMapping,
  validateMapping,
  type ColumnMapping,
} from '@/lib/export/custom-mapping';
import Modal from './Modal';
import ColumnMapperRow from './ColumnMapperRow';
import { Button, Checkbox, Field, Select, buttonClasses } from './ui';

interface Props {
  adapter: OutputAdapter;
  /** Current saved mapping for this adapter (parent owns it). */
  mapping: ColumnMapping;
  /** Persist + close. The parent updates its own state with the new value.
   *  `persisted` is false when the browser refused to store it — the mapping
   *  still applies to this download, it just will not survive a reload. */
  onSave: (next: ColumnMapping, persisted: boolean) => void;
  /** Reset this profile to the adapter's default mapping. */
  onResetToDefaults: () => void;
  /** Discard the draft and close. */
  onCancel: () => void;
}

/**
 * Modal for tuning one export profile: column order, per-column show/hide,
 * header rename, and shared options (date / time / delimiter / exclude-sim).
 *
 * The parent (ExportMenu) owns the persisted mapping. The modal edits a
 * local draft and flushes through `onSave` on confirmation. Cancel
 * discards the draft.
 */
export default function ColumnMapperModal({ adapter, mapping, onSave, onResetToDefaults, onCancel }: Props) {
  const [draft, setDraft] = useState<ColumnMapping>(mapping);
  const [error, setError] = useState<string | null>(null);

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
    // Apply either way: a mapping the browser cannot remember is still the
    // mapping the user wants for this download. The parent decides how to
    // mention it, because this modal is about to unmount.
    onSave(draft, saveMapping(draft));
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
    <Modal
      title={`Customize columns — ${adapter.label}`}
      titleId="column-mapper-title"
      onClose={onCancel}
      className="max-w-2xl"
      footer={
        <>
          <Button variant="danger" size="sm" onClick={reset} className="mr-auto">
            Reset to defaults
          </Button>
          <Button size="sm" onClick={exportJson}>
            Export mapping&hellip;
          </Button>
          {/* A label, not a button: the file input has to be the thing the
              click reaches. It still has to look and size like its siblings,
              which is what buttonClasses is exported for. */}
          <label className={buttonClasses('secondary', 'sm', 'cursor-pointer')}>
            Import mapping&hellip;
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])}
            />
          </label>
          <Button size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={save}>
            Save
          </Button>
        </>
      }
    >
      {error ? (
        <p
          role="alert"
          className="m-4 rounded-sm border border-danger/30 bg-danger-wash px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}

      <div className="space-y-5 p-4 text-sm">
        <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Date format">
            {({ id }) => (
              <Select
                id={id}
                value={draft.options.dateFormat ?? 'iso'}
                onChange={(e) => setOption('dateFormat', e.target.value as 'iso' | 'us' | 'eu')}
              >
                <option value="iso">ISO (YYYY-MM-DD)</option>
                <option value="us">US (MM/DD/YYYY)</option>
                <option value="eu">EU (DD/MM/YYYY)</option>
              </Select>
            )}
          </Field>
          <Field label="Time format">
            {({ id }) => (
              <Select
                id={id}
                value={draft.options.timeFormat ?? 'hhmm'}
                onChange={(e) => setOption('timeFormat', e.target.value as 'hhmm' | 'decimal')}
              >
                <option value="hhmm">HH:mm</option>
                <option value="decimal">Decimal hours</option>
              </Select>
            )}
          </Field>
          <Field label="Delimiter">
            {({ id }) => (
              <Select
                id={id}
                value={draft.options.delimiter ?? ','}
                onChange={(e) => setOption('delimiter', e.target.value as ',' | ';' | '\t')}
              >
                <option value=",">Comma</option>
                <option value=";">Semicolon</option>
                <option value={'\t'}>Tab</option>
              </Select>
            )}
          </Field>
          <Checkbox
            label="Exclude simulator rows"
            checked={draft.options.excludeSimulator ?? true}
            onChange={(e) => setOption('excludeSimulator', e.target.checked)}
            className="self-end pb-2"
          />
        </fieldset>

        <div>
          <h3 className="plate-label mb-2">Columns</h3>
          <ul className="divide-y divide-rule overflow-hidden rounded-sm border border-rule">
            {order.map((id, idx) => {
              const base = baseById.get(id);
              if (!base) return null;
              return (
                <ColumnMapperRow
                  key={id}
                  base={base}
                  override={draft.overrides[id]}
                  index={idx}
                  total={order.length}
                  onSetHidden={setHidden}
                  onSetHeader={setHeader}
                  onMove={move}
                />
              );
            })}
          </ul>
        </div>
      </div>
    </Modal>
  );
}
