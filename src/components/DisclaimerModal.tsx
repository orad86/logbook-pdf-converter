'use client';

import { useSyncExternalStore } from 'react';
import { useModalA11y } from './useModalA11y';

const KEY = 'logbook-disclaimer-acknowledged';

// `useSyncExternalStore` is React's API for client-only external state
// that needs to stay hydration-safe. The server snapshot says "acked"
// so SSR / `output: 'export'` render an empty DOM; the client snapshot
// reads localStorage. React handles the mismatch transition without a
// console error, unlike a lazy `useState` initializer.
//
// The native `storage` event only fires for OTHER tabs, so we keep a
// module-level Set of subscribers and notify them from `dismiss()` to
// trigger a same-tab re-read.
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = () => listeners.forEach((l) => l());
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}
function notifyLocalChange() {
  listeners.forEach((l) => l());
}
function getClientAcked() {
  return window.localStorage.getItem(KEY) === '1';
}
function getServerAcked() {
  // SSR pretends the user has already acknowledged so the modal
  // doesn't render. The client snapshot may flip it post-mount.
  return true;
}

export default function DisclaimerModal() {
  const acked = useSyncExternalStore(subscribe, getClientAcked, getServerAcked);

  function dismiss() {
    window.localStorage.setItem(KEY, '1');
    notifyLocalChange();
  }

  // Hooks must run unconditionally; useModalA11y is a no-op when the
  // dialog isn't mounted because of the early return below.
  const dialogRef = useModalA11y(dismiss);

  if (acked) return null;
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
