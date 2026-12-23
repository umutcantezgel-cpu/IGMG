'use client';

import { useId, useMemo } from 'react';
import { bildWortReihenfolge } from '@/lib/lernapp/aufgaben/auswertung/bild_wort';
import { formatiere } from '@/lib/lernapp/format';
import { richtung, type AufgabenProps } from '../typen';
import { Loesungsfach } from './Loesungsfach';
import { Optionsgruppe } from './Optionsgruppe';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteBildWort as bewerte } from '@/lib/lernapp/aufgaben/auswertung/bild_wort';

/**
 * Übungstyp `bild_wort` (PLAN §4, KERN 4.0 §5/§7): Bildkarte als Druckstock auf der Tafel: dieselben Pfade im 24er
 * Raster zweimal, als versetzte Goldfläche und als kräftige Kontur darüber (nur geprüfte Pfaddaten, kein HTML), darunter das
 * Fach für das Wort und die Wörter als Radiogruppe. Vor der Antwort trägt das Bild nur den
 * Hinweis „Bildübung“, danach die Beschreibung (Übersetzung) – sichtbar und vorgelesen.
 */
export default function BildWort({
  aufgabe,
  texte,
  sprache,
  ziffern,
  gesperrt,
  auswertung,
  antwort,
  setzeAntwort,
}: AufgabenProps<'bild_wort'>) {
  const id = useId();
  const reihe = useMemo(() => bildWortReihenfolge(aufgabe), [aufgabe]);
  const t = texte.bild_wort;
  const b = aufgabe.beschreibung;
  const gelegt = auswertung ? aufgabe.richtig : (antwort?.wahl ?? null);
  const pfade = aufgabe.bild.pfade.map((d, i) => <path key={i} d={d} />);
  const [vor, nach] = formatiere(t.beschreibung, { text: '\u0000' }, sprache, ziffern).split('\u0000');
  const bild = (
    <figure aria-labelledby={`${id}-bild`} className="lerntafel druckstock">
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g className="druckstock-farbe">{pfade}</g>
        <g>{pfade}</g>
      </svg>
      <Loesungsfach
        im="zeile"
        wort={gelegt === null ? null : (aufgabe.optionen[gelegt]?.text ?? null)}
        stand={auswertung ? 'geloest' : gelegt === null ? 'leer' : 'gelegt'}
        sprache={aufgabe.optionen[0]?.sprache ?? sprache}
      />
      <figcaption id={`${id}-bild`} className={auswertung && b ? 'text-18' : 'sr-only'}>
        {auswertung && b ? (
          <>
            {vor}
            <bdi lang={b.sprache} dir={richtung(b.sprache)} className="font-bold">
              {b.text}
            </bdi>
            {nach}
          </>
        ) : (
          t.bild
        )}
      </figcaption>
    </figure>
  );
  return (
    <Optionsgruppe
      legende={t.optionen}
      tasten={t.tasten}
      optionen={aufgabe.optionen}
      reihe={reihe}
      wahl={antwort?.wahl ?? null}
      setzeWahl={(wahl) => setzeAntwort({ typ: 'bild_wort', wahl })}
      gesperrt={gesperrt}
      richtig={auswertung ? aufgabe.richtig : null}
      ui={sprache}
      ziffern={ziffern}
      kopf={bild}
    />
  );
}
