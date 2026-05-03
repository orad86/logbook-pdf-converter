'use client';

import { useEffect, useState } from 'react';
import { SW_UPDATE_EVENT } from '@/app/register-sw';

interface UpdateEventDetail {
  worker: ServiceWorker;
}

/**
 * Listens for the SW_UPDATE_EVENT dispatched by RegisterSW and offers
 * the user a one-click refresh that posts SKIP_WAITING to the new
 * worker. controllerchange in RegisterSW handles the actual reload.
 */
export default function UpdateToast() {
  const [worker, setWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<UpdateEventDetail>).detail;
      if (detail?.worker) setWorker(detail.worker);
    };
    window.addEventListener(SW_UPDATE_EVENT, handler);
    return () => window.removeEventListener(SW_UPDATE_EVENT, handler);
  }, []);

  if (!worker) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border border-sky-700 bg-slate-900 shadow-lg p-4 text-sm flex items-start gap-3"
    >
      <div className="flex-1 space-y-1">
        <div className="font-medium">A new version is available</div>
        <div className="opacity-70 text-xs">Refresh to apply the update.</div>
      </div>
      <button
        type="button"
        onClick={() => worker.postMessage({ type: 'SKIP_WAITING' })}
        className="rounded bg-sky-600 hover:bg-sky-500 px-3 py-1 text-sm whitespace-nowrap"
      >
        Refresh
      </button>
    </div>
  );
}
