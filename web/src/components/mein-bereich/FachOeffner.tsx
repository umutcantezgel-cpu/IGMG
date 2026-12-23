'use client';

import { useEffect } from 'react';

/** Holt das Ziel ins Bild, sobald es gezeichnet ist: Im Bild nach dem Öffnen gilt der Inhalt eines `details` noch als verborgen */
function zeigen(ziel: Element, versuche = 30) {
  if (ziel.checkVisibility() || versuche === 0) ziel.scrollIntoView({ behavior: 'instant' });
  else requestAnimationFrame(() => zeigen(ziel, versuche - 1));
}

/** Öffnet alle `details` um das Sprungziel der Adresse */
function oeffnen() {
  const id = decodeURIComponent(location.hash.slice(1));
  const ziel = id ? document.getElementById(id) : null;
  if (!ziel) return;
  for (let d = ziel.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
  requestAnimationFrame(() => zeigen(ziel));
}

/**
 * Beim vollständigen Laden öffnet der Browser ein Fach mit Sprungziel selbst. Wer innerhalb der Seite über einen Verweis mit
 * `#…` kommt (Next.js wechselt ohne Laden), braucht diese Hilfe. Rendert nichts.
 */
export function FachOeffner() {
  useEffect(() => {
    oeffnen();
    window.addEventListener('hashchange', oeffnen);
    return () => window.removeEventListener('hashchange', oeffnen);
  }, []);
  return null;
}
