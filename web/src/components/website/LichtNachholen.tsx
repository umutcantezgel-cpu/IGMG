'use client';

import { useEffect } from 'react';

/**
 * Fehlerseiten entstehen manchmal erst im Browser. Dann steht das Skript aus `LichtDerZeit` zwar im Dokument, läuft aber
 * nicht: Die Nachtfassung ginge verloren und ihr Schalter bliebe stumm. Hier wird es einmal nachgeholt, notfalls erst, wenn
 * der Inhalt nachgereicht ist. Die Insel gehört ins Layout: Als eigene Insel der Fehlerseite ließ sie Turbopack das
 * gemeinsame Skriptstück doppelt ausliefern (+9 kB je Seite).
 */
export function LichtNachholen() {
  useEffect(() => {
    const hole = () => {
      if (document.documentElement.dataset.nachtwahl) return true;
      const alt = document.getElementById('licht-der-zeit');
      if (!alt?.textContent) return false;
      const neu = document.createElement('script');
      neu.textContent = alt.textContent;
      document.head.append(neu);
      return true;
    };
    if (hole()) return;
    const warte = new MutationObserver(() => {
      if (hole()) warte.disconnect();
    });
    warte.observe(document.body, { childList: true, subtree: true });
    return () => warte.disconnect();
  }, []);
  return null;
}
