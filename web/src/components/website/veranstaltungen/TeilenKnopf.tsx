'use client';

import { Share2 } from 'lucide-react';
import { useState } from 'react';

/**
 * „Teilen“ (design/EventDetails.dc.html D:42): Teilen-Dialog des Geräts, sonst Link in die Zwischenablage.
 * Rückmeldung über eine Live-Region (WCAG 4.1.3). Keine Dritt-Dienste.
 */
export function TeilenKnopf({
  titel,
  texte,
  aufFarbe = false,
}: {
  titel: string;
  texte: { teilen: string; kopiert: string; fehler: string };
  /** Auf farbiger Fläche: weißer Rahmen, weiße Schrift */
  aufFarbe?: boolean;
}) {
  const [meldung, setMeldung] = useState('');
  async function teilen() {
    const url = window.location.href.split('#')[0];
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: titel, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMeldung(texte.kopiert);
    } catch {
      setMeldung(texte.fehler);
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={teilen}
        className={`inline-flex min-h-14 druck cursor-pointer items-center gap-2.5 rounded-pill border-2 px-5 text-18 font-bold transition duration-(--dauer-rueckmeldung) ${aufFarbe ? 'border-weiss text-weiss outline-weiss hover:bg-weiss hover:text-tinte' : 'border-tinte text-tinte hover:bg-sand'}`}
      >
        <Share2 aria-hidden className="size-5" />
        {texte.teilen}
      </button>
      <span role="status" className={`text-16 empty:hidden ${aufFarbe ? 'text-weiss' : 'text-gruen-800'}`}>
        {meldung}
      </span>
    </>
  );
}
