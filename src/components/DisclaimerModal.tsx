'use client';

import { useEffect, useState } from 'react';

const KEY = 'logbook-disclaimer-acknowledged';

export default function DisclaimerModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.localStorage.getItem(KEY) !== '1') setOpen(true);
  }, []);

  function dismiss() {
    window.localStorage.setItem(KEY, '1');
    setOpen(false);
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-lg max-w-md p-5 space-y-3 text-sm">
        <h2 className="text-base font-medium">Before you import</h2>
        <p>
          This tool extracts flight data from operator PDFs and converts it to CSV / JSON for logbook apps. Always
          verify the converted output against the source PDF before importing it into your logbook of record.
        </p>
        <p>
          PDFs are parsed entirely in your browser and are not uploaded anywhere.
        </p>
        <button
          onClick={dismiss}
          className="rounded bg-sky-600 hover:bg-sky-500 px-3 py-1 text-sm"
        >
          I understand
        </button>
      </div>
    </div>
  );
}
