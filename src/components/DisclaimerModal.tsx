'use client';

import { useSyncExternalStore } from 'react';
import Modal from './Modal';
import { Button } from './ui';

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

  if (acked) return null;

  return (
    <Modal
      title="Before you import"
      titleId="disclaimer-title"
      onClose={dismiss}
      // First-run acknowledgement: no close affordance and no dismiss-by-
      // scrim, so the only way out is the explicit button. Esc still works —
      // useModalA11y wires it to onClose, which is the same acknowledgement.
      hideClose
      staticBackdrop
      className="max-w-md"
      footer={
        <Button variant="primary" onClick={dismiss} className="ml-auto">
          I understand
        </Button>
      }
    >
      <div className="space-y-3 px-5 py-4 text-sm text-ink-2">
        <p>
          This tool extracts flight data from operator PDFs and converts it to CSV / JSON for
          logbook apps. Always verify the converted output against the source PDF before importing
          it into your logbook of record.
        </p>
        <p>PDFs are parsed entirely in your browser and are not uploaded anywhere.</p>
      </div>
    </Modal>
  );
}
