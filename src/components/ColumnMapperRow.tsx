'use client';

import type { ColumnSpec } from '@/lib/export/types';
import type { ColumnOverride } from '@/lib/export/custom-mapping';

interface Props {
  /** The adapter's default column spec for this column id. */
  base: ColumnSpec;
  /** User override (if any) for this column id. */
  override: ColumnOverride | undefined;
  /** Position of this row in the visible list (0-based). */
  index: number;
  /** Total visible rows; disables the "move down" button on the last row. */
  total: number;
  onSetHidden: (id: string, hidden: boolean) => void;
  onSetHeader: (id: string, header: string) => void;
  onMove: (index: number, delta: number) => void;
}

/**
 * Single row inside the column-mapper modal: show/hide checkbox, header
 * rename input, and up/down reorder buttons for one column.
 */
export default function ColumnMapperRow({
  base,
  override,
  index,
  total,
  onSetHidden,
  onSetHeader,
  onMove,
}: Props) {
  const hidden = override?.hidden ?? false;
  const header = override?.header ?? base.header;
  return (
    <li className="flex items-center gap-2 p-2">
      <input
        type="checkbox"
        checked={!hidden}
        onChange={(e) => onSetHidden(base.id, !e.target.checked)}
        title="Show / hide column"
      />
      <input
        type="text"
        value={header}
        onChange={(e) => onSetHeader(base.id, e.target.value)}
        className="bg-slate-800 border border-slate-700 rounded px-2 py-1 flex-1 text-xs"
      />
      <span className="opacity-50 text-xs w-32 truncate" title={base.id}>
        {base.id}
      </span>
      <button
        onClick={() => onMove(index, -1)}
        disabled={index === 0}
        className="px-2 py-1 disabled:opacity-30"
        aria-label={`Move ${base.header} up`}
      >
        ↑
      </button>
      <button
        onClick={() => onMove(index, 1)}
        disabled={index === total - 1}
        className="px-2 py-1 disabled:opacity-30"
        aria-label={`Move ${base.header} down`}
      >
        ↓
      </button>
    </li>
  );
}
