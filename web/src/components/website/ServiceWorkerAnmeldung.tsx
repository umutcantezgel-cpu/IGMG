'use client';

import { useEffect } from 'react';
import { hoereAufAngebot } from '@/lib/pwa/ablegen';

/**
 * Meldet den Service Worker an (D-P1): nur im Produktionsbetrieb und nur in sicheren Kontexten (https oder localhost).
 * Keine Daten, keine Meldungen an Dritte – der Worker hält nur öffentliche Seiten (Gebetszeiten, Tesbih, Kalender, Offline-Seite)
 * und unveränderliche Dateien vor.
 */
export function ServiceWorkerAnmeldung() {
  useEffect(() => {
    hoereAufAngebot();
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
  }, []);
  return null;
}
