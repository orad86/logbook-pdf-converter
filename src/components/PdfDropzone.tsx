'use client';

import { useCallback, useRef, useState } from 'react';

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
        className={[
          'w-full border-2 border-dashed rounded-lg p-10 text-center transition-colors',
          hover ? 'border-sky-400 bg-sky-400/10' : 'border-slate-600 hover:border-slate-400',
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400',
        ].join(' ')}
      >
        <span className="block text-base font-medium">Drop your flight-hours PDF here</span>
        <span className="block text-sm opacity-70 mt-1">
          or click to choose a file. PDFs never leave your browser.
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
