"use client";

import { useEffect } from "react";

/**
 * Registers the service worker once the page is idle.
 *
 * Registration is deferred so it never competes with the first render on
 * slow mobile connections. In development the worker is skipped entirely to
 * avoid stale-asset confusion while iterating.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // A failed registration must never break the page.
      });
    };

    if ("requestIdleCallback" in window) {
      const idleId = window.requestIdleCallback(register);
      return () => window.cancelIdleCallback(idleId);
    }

    const timeoutId = setTimeout(register, 2000);
    return () => clearTimeout(timeoutId);
  }, []);

  return null;
}
