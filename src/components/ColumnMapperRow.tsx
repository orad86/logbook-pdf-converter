'use client';

import type { ColumnSpec } from '@/lib/export/types';
import type { ColumnOverride } from '@/lib/export/custom-mapping';
import { IconButton, IconChevronDown, IconChevronUp, Input } from './ui';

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
    <li className="flex items-center gap-2 bg-paper-raised p-2">
      <input
        type="checkbox"
        checked={!hidden}
        onChange={(e) => onSetHidden(base.id, !e.target.checked)}
        aria-label={`Include the ${base.header} column`}
        className="size-4 shrink-0 accent-[--accent-strong]"
      />
      <Input
        type="text"
        value={header}
        onChange={(e) => onSetHeader(base.id, e.target.value)}
        aria-label={`Header text for the ${base.header} column`}
        className="flex-1 py-1 text-xs"
      />
      <span className="hidden w-32 truncate font-mono text-2xs text-ink-3 sm:block" title={base.id}>
        {base.id}
      </span>
      {/* 44px targets, not the bare glyphs these used to be — the reorder
          arrows are the densest touch controls in the app. */}
      <IconButton
        label={`Move ${base.header} up`}
        icon={<IconChevronUp className="size-4" />}
        onClick={() => onMove(index, -1)}
        disabled={index === 0}
      />
      <IconButton
        label={`Move ${base.header} down`}
        icon={<IconChevronDown className="size-4" />}
        onClick={() => onMove(index, 1)}
        disabled={index === total - 1}
      />
    </li>
  );
}
