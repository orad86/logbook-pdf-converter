'use client';

import { useEffect } from 'react';
import { log } from '@/lib/logger';

export const SW_UPDATE_EVENT = 'logbook-sw-update';

/**
 * Registers /sw.js after first paint and dispatches `SW_UPDATE_EVENT`
 * on `window` whenever a newer service worker is installed and waiting
 * for activation. The page listens for this event and shows a refresh
 * prompt; on accept, it postMessages 'SKIP_WAITING' to the new worker.
 *
 * No-op outside production (HMR-friendly) and on browsers without SW.
 */
export default function RegisterSW() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;

    // In dev, actively unregister any stale production SW left over
    // from a previous `npm run build` / `vercel dev` session. A
    // production SW intercepting dev requests serves cached old assets
    // (including the previous pdfjs worker) and breaks HMR.
    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) reg.unregister();
      });
      return;
    }

    const onLoad = () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          log.info('sw.registered', { scope: reg.scope });
          // Newly registered, no controller yet — that's the first install,
          // not an update.
          if (!navigator.serviceWorker.controller) return;

          if (reg.waiting) notifyUpdate(reg.waiting);

          reg.addEventListener('updatefound', () => {
            const next = reg.installing;
            if (!next) return;
            next.addEventListener('statechange', () => {
              if (next.state === 'installed' && navigator.serviceWorker.controller) {
                log.info('sw.update_available');
                notifyUpdate(next);
              }
            });
          });
        })
        .catch((err) => {
          // Failures here are non-fatal — the app works without offline support.
          log.warn('sw.register_failed', { message: err instanceof Error ? err.message : String(err) });
        });

      // Reload when the new worker takes control after the user accepts.
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });
    };

    if (document.readyState === 'complete') {
      onLoad();
      return;
    }
    window.addEventListener('load', onLoad, { once: true });
    // Harmless today because this component lives for the lifetime of the
    // app, but an un-removed listener stops being harmless quietly.
    return () => window.removeEventListener('load', onLoad);
  }, []);

  return null;
}

function notifyUpdate(worker: ServiceWorker) {
  window.dispatchEvent(
    new CustomEvent(SW_UPDATE_EVENT, { detail: { worker } }),
  );
}
