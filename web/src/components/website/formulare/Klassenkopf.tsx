'use client';

import '@/app/gestaltung/klassenbild.css';
import '@/app/gestaltung/klassenkopf.css';
import { type ReactNode, useSyncExternalStore } from 'react';
import { hoereKlassenstand, liesKlassenstand } from '@/lib/lernen/klassenstand';

const nichts = () => '';

/**
 * Die Klassentür kommt mit (Welle 27): Wer auf `/bildung/korankurse` eine Tür geöffnet hat, sieht sie im Kopf der Voranmeldung wieder
 * aufgehen, mit Klasse, Alter und Beitrag. Wählt man im Formular eine andere Klasse, geht oben deren Tür auf. Sie steht
 * anstelle des Einleitungssatzes, damit der Kopf kurz bleibt; der Satz bleibt für Vorleseprogramme da.
 */
export function Klassenkopf({
  satz,
  tueren,
}: {
  satz: string;
  tueren: { klasse: string; titel: string; zeile: string; bild: ReactNode }[];
}) {
  const klasse = useSyncExternalStore(hoereKlassenstand, liesKlassenstand, nichts);
  const tuer = tueren.find((t) => t.klasse === klasse);
  return (
    <>
      <p
        data-tuer={tuer ? '' : undefined}
        className="max-w-text text-20 leading-einleitung text-pretty text-licht-text-2 data-tuer:sr-only"
      >
        {satz}
      </p>
      {tuer ? (
        <div key={tuer.klasse} className="klassenkopf">
          <span aria-hidden data-taglicht="" className="klassenkopf-tuer">
            {tuer.bild}
          </span>
          <p className="flex min-w-0 flex-col gap-1">
            <strong className="font-display text-24 leading-tight font-bold text-licht-text md:text-30">{tuer.titel}</strong>
            <span className="text-18 leading-snug md:text-20">{tuer.zeile}</span>
          </p>
        </div>
      ) : null}
    </>
  );
}
