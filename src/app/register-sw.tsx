'use client';

import { useEffect } from 'react';

/**
 * Registers /sw.js after first paint. No-op when the browser doesn't
 * support service workers, or in dev (where caching the shell would
 * just get in the way of HMR).
 */
export default function RegisterSW() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') return;
    const onLoad = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Failures here are non-fatal — the app works without offline support.
      });
    };
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad, { once: true });
  }, []);
  return null;
}
