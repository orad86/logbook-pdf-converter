'use client';

import { useEffect, useState } from 'react';
import { SW_UPDATE_EVENT } from '@/app/register-sw';
import { Button } from './ui';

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
    // bottom-4 alone sits in the home-indicator zone on iPhone now that the
    // layout extends under it (viewport-fit=cover); the inset floors it.
    <div
      role="status"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-50 flex max-w-sm animate-rise items-center gap-3 rounded-md border border-rule-strong bg-paper-raised p-4 text-sm shadow-lg"
    >
      <div className="flex-1 space-y-0.5">
        <div className="font-medium text-ink">A new version is available</div>
        <div className="text-xs text-ink-2">Refresh to apply the update.</div>
      </div>
      <Button
        variant="primary"
        size="sm"
        onClick={() => worker.postMessage({ type: 'SKIP_WAITING' })}
      >
        Refresh
      </Button>
    </div>
  );
}
