'use client';

import { useState } from 'react';
import { useModalA11y } from './useModalA11y';

const KEY = 'logbook-disclaimer-acknowledged';

export default function DisclaimerModal() {
  // Lazy initial state runs once on first render (client-only since this
  // component is 'use client'). React 19's react-hooks/set-state-in-effect
  // rule disallows the legacy useEffect-then-setState pattern.
  const [open, setOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(KEY) !== '1';
  });

  function dismiss() {
    window.localStorage.setItem(KEY, '1');
    setOpen(false);
  }

  // Hooks must run unconditionally; useModalA11y is a no-op if the
  // dialog isn't mounted because we early-return below.
  const dialogRef = useModalA11y(dismiss);

  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="disclaimer-title"
        className="bg-slate-900 border border-slate-700 rounded-lg max-w-md p-5 space-y-3 text-sm"
      >
        <h2 id="disclaimer-title" className="text-base font-medium">
          Before you import
        </h2>
        <p>
          This tool extracts flight data from operator PDFs and converts it to CSV / JSON for logbook apps.
          Always verify the converted output against the source PDF before importing it into your logbook of
          record.
        </p>
        <p>PDFs are parsed entirely in your browser and are not uploaded anywhere.</p>
        <button
          onClick={dismiss}
          className="rounded bg-sky-600 hover:bg-sky-500 px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          I understand
        </button>
      </div>
    </div>
  );
}
