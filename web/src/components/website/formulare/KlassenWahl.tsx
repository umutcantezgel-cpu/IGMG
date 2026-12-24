'use client';

import '@/app/gestaltung/formular.css';
import { CircleAlert } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { gleite, ladeBewegung } from '@/lib/gestaltung/spaeter';
import { klassen } from '@/lib/klassen';
import { klasseFuerGeburt } from '@/lib/lernen/klassenalter';
import { meldeKlassenstand } from '@/lib/lernen/klassenstand';

type Klassenoption = { wert: string; label: string; kurz: string; beschreibung: string; zusatz?: string };

/** Feld des Geburtsdatums (`feldId('geburtsdatum')`); es steht vom Server gerendert über der Klassenwahl */
const GEBURT = 'feld-geburtsdatum';
const ID = 'feld-klasse';
const ohneAbo = () => () => undefined;
const klasseAusAdresse = () => new URLSearchParams(window.location.search).get('klasse') ?? '';
const nichts = () => '';

/** Was zum eingetragenen Geburtsdatum passt, als Text (`klasse|jahre|zuJung`), damit React gleiche Stände erkennt */
function passung(): string {
  const feld = document.getElementById(GEBURT);
  const heute = new Date().toLocaleDateString('sv-SE');
  const p = feld instanceof HTMLInputElement ? klasseFuerGeburt(feld.value, heute) : null;
  return p ? `${p.klasse}|${p.jahre}|${p.zuJung ? 1 : 0}` : '';
}

/**
 * „Erst das Kind, dann die Klasse“ (Welle 20, A2): die drei Klassen der Voranmeldung, aufgebaut wie `FeldOptionen`. Steht das
 * Geburtsdatum, gleitet die passende Klasse nach oben und trägt ein goldenes Siegel; verschwindet das Datum, ist es wieder weg. Wer
 * eine andere nimmt, liest einen freundlichen Satz – das Alter schlägt nur vor, gewählt wird immer von Hand.
 * Kommt man von einer Klassentür der Korankurse (`?klasse=`), ist diese Klasse schon gewählt; der Wert vom Server geht vor. Beim
 * Geschwisterkind zählt die Adresse nicht mehr (`ausAdresse`). Kein next-intl im Browser: Texte kommen fertig vom Server.
 */
export function KlassenWahl({
  label,
  pflicht,
  optionen,
  wert,
  ausAdresse,
  fehler,
  texte,
}: {
  label: string;
  pflicht: string;
  optionen: Klassenoption[];
  wert?: string;
  ausAdresse: boolean;
  fehler?: string;
  /** `siegel` und `andere` mit den Platzhaltern {jahre} und {klasse} */
  texte: { siegel: string; andere: string; zuJung: string };
}) {
  const liste = useRef<HTMLDivElement>(null);
  useEffect(ladeBewegung, []);
  const adresse = useSyncExternalStore(ohneAbo, ausAdresse ? klasseAusAdresse : nichts, nichts);
  const abo = useCallback((melde: () => void) => {
    const beiEingabe = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.id === GEBURT) gleite(liste.current, () => flushSync(melde));
    };
    document.addEventListener('input', beiEingabe);
    return () => document.removeEventListener('input', beiEingabe);
  }, []);
  const [klasse, jahre, zuJung] = useSyncExternalStore(abo, passung, nichts).split('|');
  const [angetippt, setAngetippt] = useState<string>();
  const vorwahl = optionen.some((o) => o.wert === (wert ?? adresse)) ? (wert ?? adresse) : '';
  const gewaehlt = angetippt ?? vorwahl;
  // Der Kopf der Seite zeigt die Tür dieser Klasse (`Klassenkopf`)
  useLayoutEffect(() => meldeKlassenstand(gewaehlt), [gewaehlt]);
  const passt = zuJung === '0' ? optionen.find((o) => o.wert === klasse) : undefined;
  const reihe = passt ? [passt, ...optionen.filter((o) => o !== passt)] : optionen;
  const siegel = texte.siegel.replace('{jahre}', jahre ?? '');
  const satz =
    zuJung === '1'
      ? texte.zuJung
      : passt && gewaehlt && gewaehlt !== passt.wert
        ? texte.andere.replace('{jahre}', jahre ?? '').replace('{klasse}', passt.kurz)
        : '';
  return (
    <fieldset
      aria-describedby={fehler ? `${ID}-fehler` : undefined}
      aria-invalid={fehler ? true : undefined}
      className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
    >
      <legend className="mb-2 p-0 text-18 font-bold">
        {label} <span className="font-normal text-tinte-2">{pflicht}</span>
      </legend>
      <div ref={liste} className="grid gap-3">
        {reihe.map((o, i) => (
          <label
            key={o.wert}
            data-gleitet={o.wert}
            className={klassen(
              'relative flex min-h-16 cursor-pointer items-center gap-4 rounded-md border-2 bg-weiss px-4 py-3 transition-colors duration-(--dauer-rueckmeldung) hover:border-tinte has-checked:border-gruen-950 has-checked:bg-gruen-100 motion-reduce:transition-none',
              fehler ? 'border-fehler' : 'border-rand',
              o === passt && 'klassenwahl-passt',
            )}
          >
            <input
              // Neu ansetzen, sobald Adresse oder Server etwas anderes vorgeben: `defaultChecked` gilt nur beim Einsetzen
              key={vorwahl}
              id={i === 0 ? ID : undefined}
              type="radio"
              name="klasse"
              value={o.wert}
              defaultChecked={o.wert === vorwahl}
              onChange={() => setAngetippt(o.wert)}
              className="size-6 shrink-0 accent-gruen-700"
            />
            <span className="flex min-w-0 flex-1 flex-col gap-x-6 leading-snug sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <strong className="text-20">{o.label}</strong>
              <span className="text-16 text-tinte-2 sm:col-start-1">{o.beschreibung}</span>
              {o.zusatz ? (
                <span className="mt-1.5 self-start font-display text-24 font-bold sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:self-center">
                  {o.zusatz}
                </span>
              ) : null}
            </span>
            {o === passt ? (
              <span className="klassensiegel">
                <span aria-hidden className="klassensiegel-stern">
                  <span className="sternform">
                    <span className="sternform" />
                  </span>
                  <span>{jahre}</span>
                </span>
                {siegel}
              </span>
            ) : null}
          </label>
        ))}
      </div>
      {/* Bleibt immer da, damit Vorleseprogramme den Wechsel hören */}
      <p role="status" className={klassen('max-w-text text-18 text-pretty', !satz && 'sr-only')}>
        {satz || (passt ? `${passt.kurz}: ${siegel}` : '')}
      </p>
      {fehler ? (
        <p id={`${ID}-fehler`} className="flex items-start gap-1.5 text-16 font-bold text-fehler">
          <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{fehler}</span>
        </p>
      ) : null}
    </fieldset>
  );
}
