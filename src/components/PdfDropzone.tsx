'use client';

import { useCallback, useRef, useState } from 'react';
import { IconUpload, cn } from './ui';

interface Props {
  /** Called with PDFs found in the drop or file-picker (non-PDFs are filtered out). */
  onFiles: (files: File[]) => void;
  /** Visually + functionally disables drop and click while a parse is in flight. */
  disabled?: boolean;
}

/**
 * Drag-and-drop + tap-to-pick file input that only accepts PDFs.
 * Non-PDF files are filtered silently (matches the App Store
 * expectation of graceful handling rather than error dialogs).
 *
 * Styled as the blank logbook page: the `.neatline` double chart rule from
 * the house layer, which is reserved for hero and empty surfaces. This is the
 * first thing a new user sees and the only thing on the page, so it earns it.
 */
export default function PdfDropzone({ onFiles, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [hover, setHover] = useState(false);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return;
      const pdfs = Array.from(files).filter(
        (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
      );
      if (pdfs.length) onFiles(pdfs);
    },
    [onFiles],
  );

  function open() {
    if (!disabled) inputRef.current?.click();
  }

  return (
    // The outer wrapper has the drop handlers (button can't be a drop
    // target reliably). The inner button carries semantic + keyboard
    // affordance for click activation.
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setHover(true);
      }}
      onDragLeave={() => setHover(false)}
      onDrop={(e) => {
        e.preventDefault();
        setHover(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
    >
      <button
        type="button"
        onClick={open}
        disabled={disabled}
        aria-label="Choose a PDF file or drop one here"
        aria-busy={disabled || undefined}
        className={cn(
          'neatline flex w-full flex-col items-center gap-4 rounded-md px-6 py-14 text-center',
          'transition-colors duration-[--dur-base] ease-out',
          hover ? 'bg-accent-wash' : 'bg-paper-raised',
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-paper-sunk',
        )}
      >
        <IconUpload className={cn('size-8', hover ? 'text-accent' : 'text-ink-3')} />
        <span className="space-y-1.5">
          <span className="block font-display text-lg font-semibold text-ink">
            Drop your flight-hours PDF here
          </span>
          <span className="block text-sm text-ink-2">
            or click to choose a file. PDFs never leave your browser.
          </span>
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
