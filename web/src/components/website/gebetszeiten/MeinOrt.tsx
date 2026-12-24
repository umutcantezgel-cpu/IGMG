'use client';
'use no memo';

import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { Berechnungseinstellungen } from '@/lib/gebetszeiten/typen';
import { leseGemerktenOrt, ORT_SPEICHER, type GemerkterOrt } from '@/lib/gebetszeiten/ort';
import type { MeinOrtTexte } from './MeinOrtRechner';

/** Rechner mit adhan und Ortsliste: lädt erst nach einem Klick (bzw. bei gemerktem Ort), nie mit der Seite (K-12). */
const MeinOrtRechner = lazy(() => import('./MeinOrtRechner').then((m) => ({ default: m.MeinOrtRechner })));

export type { MeinOrtTexte };
type Start = { art: 'gps' } | { art: 'liste' } | { art: 'gemerkt'; ort: GemerkterOrt };

/**
 * Tab „Mein Ort“ (AUFTRAG 3.8, B-21): zwei Knöpfe – Standort verwenden oder Ort wählen. Erst danach lädt der Rechner.
 * Der Standort wird im Browser gerundet und nie gesendet; gemerkt wird nur nach ausdrücklichem Haken (localStorage).
 */
export function MeinOrt({
  texte,
  einstellungen,
  sprache,
  symbole,
}: {
  texte: MeinOrtTexte;
  einstellungen: Berechnungseinstellungen;
  sprache: string;
  symbole: { gps: ReactNode; liste: ReactNode };
}) {
  const [start, setStart] = useState<Start | null>(null);

  useEffect(() => {
    let gemerkt: GemerkterOrt | null = null;
    try {
      gemerkt = leseGemerktenOrt(window.localStorage.getItem(ORT_SPEICHER));
    } catch {
      gemerkt = null;
    }
    // Einmaliger Abgleich mit dem Gerätespeicher nach dem Laden (externes System); ohne gemerkten Ort bleibt alles stehen.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (gemerkt) setStart({ art: 'gemerkt', ort: gemerkt });
  }, []);

  if (start) {
    return (
      <Suspense
        fallback={
          <p role="status" className="min-h-12 text-tinte-2">
            {texte.laedt}
          </p>
        }
      >
        <MeinOrtRechner
          texte={texte}
          einstellungen={einstellungen}
          sprache={sprache}
          start={start}
          zurueck={() => setStart(null)}
          symbole={symbole}
        />
      </Suspense>
    );
  }

  return (
    <section aria-labelledby="mein-ort-titel" className="grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="flex max-w-text flex-col gap-4">
        <h2 id="mein-ort-titel" className="text-display-2 font-bold text-balance">
          {texte.titel}
        </h2>
        <p className="text-20 leading-einleitung text-tinte-2">{texte.einleitung}</p>
      </div>
      <div className="flex flex-col gap-3 lg:pt-2">
        <button
          type="button"
          onClick={() => setStart({ art: 'gps' })}
          className="inline-flex min-h-18 druck cursor-pointer items-center gap-3 rounded-pill bg-gruen-950 px-6 text-start text-18 leading-tight font-bold text-weiss transition duration-(--dauer-rueckmeldung) hover:bg-gruen-800 md:gap-4 md:px-8 md:text-20"
        >
          {symbole.gps}
          <span>{texte.standortVerwenden}</span>
        </button>
        <button
          type="button"
          onClick={() => setStart({ art: 'liste' })}
          className="inline-flex min-h-18 druck cursor-pointer items-center gap-3 rounded-pill border-2 border-tinte px-6 text-start text-18 leading-tight font-bold text-tinte transition duration-(--dauer-rueckmeldung) hover:bg-gruen-950 hover:text-weiss md:gap-4 md:px-8 md:text-20"
        >
          {symbole.liste}
          <span>{texte.ortWaehlen}</span>
        </button>
        <p className="mt-2 max-w-text text-18 leading-normal text-tinte-2">{texte.datenschutz}</p>
      </div>
      <noscript>
        <p className="text-18 text-tinte-2">{texte.ohneJs}</p>
      </noscript>
    </section>
  );
}
