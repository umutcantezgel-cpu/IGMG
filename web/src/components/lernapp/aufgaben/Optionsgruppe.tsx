'use client';

import { Fragment, type KeyboardEvent, type ReactNode, useId, useRef } from 'react';
import type { Inhalt } from '@/lib/lernapp/aufgaben/grundlagen';
import { formatiere, zahl, type Ziffern } from '@/lib/lernapp/format';
import { InhaltText } from '../InhaltText';
import { richtung, type UiSprache } from '../typen';
import { OPTION, PLATTE, plattenstand, TAFELPAAR, wortmass } from './optionsstil';
import { Plattenstern } from './Plattenstern';

/**
 * Radiogruppe der Übungstypen mit Wahl (PLAN §4: `bild_wort`, `hoeren_waehlen`, `minimalpaare`, `luecke`, `harakat`; L2-03:
 * `wahr_falsch`, `zuordnen` je Eintrag, `fallfrage`, `koran_wort`) nach
 * dem Muster von `Auswahl.tsx`: echte Optionsfelder (Pfeiltasten folgen der Schreibrichtung), Ziffern 1–n wählen direkt,
 * Enter prüft. Nach dem Prüfen: richtige Option grün mit Haken, gewählte andere in Fehlerfarbe mit Strich, Rest gedämpft –
 * Farbe nie allein (das Rückmeldeblatt sagt es in Worten).
 */
export function Optionsgruppe({
  legende,
  tasten,
  optionen,
  reihe,
  wahl,
  setzeWahl,
  gesperrt,
  richtig,
  ui,
  ziffern,
  gross = false,
  beschreibung,
  kopf,
  legendeSprache,
  alsText = false,
  beschriebenVon,
  untereinander = false,
  fuss,
}: {
  legende: string;
  /** Tastenhinweis mit `{n}` */
  tasten: string;
  optionen: readonly Inhalt[];
  /** Anzeigereihenfolge (Indizes in `optionen`) */
  reihe: readonly number[];
  wahl: number | null;
  setzeWahl: (i: number) => void;
  gesperrt: boolean;
  /** nach dem Prüfen: Index der richtigen Option; vorher null */
  richtig: number | null;
  ui: UiSprache;
  ziffern: Ziffern;
  gross?: boolean;
  /** zusätzliche Beschreibung je Option für Screenreader (z. B. Namen der Vokalzeichen) */
  beschreibung?: (i: number) => string;
  /** Inhalt über den Optionen (Vorgabe, Bild, Abspieler) */
  kopf?: ReactNode;
  /** Sprache der Legende, wenn sie Inhalt ist (z. B. ein Eintrag beim Zuordnen) – `lang`/`dir` */
  legendeSprache?: UiSprache;
  /** Optionen sind Texte der Oberfläche („stimmt“, „stimmt nicht“): ohne eigene Sprache und Kursschrift */
  alsText?: boolean;
  /** Kennung eines Elements, das die Gruppe zusätzlich beschreibt (z. B. der Satz mit „…“ beim Lückentext) – vor dem Tastenhinweis */
  beschriebenVon?: string;
  /** mehrere Gruppen in einer Aufgabe: Kopf über den Optionen statt daneben */
  untereinander?: boolean;
  /** Inhalt unter den Optionen (Begründung nach dem Prüfen) */
  fuss?: ReactNode;
}) {
  const id = useId();
  // einzelne große Wörter stehen als Kacheln nebeneinander, Sätze untereinander
  const kacheln = gross && optionen.every((o) => o.text.length < 20);
  const gruppe = useRef<HTMLDivElement>(null);

  function taste(e: KeyboardEvent<HTMLDivElement>) {
    if (gesperrt) return;
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= reihe.length) {
      e.preventDefault();
      setzeWahl(reihe[n - 1] as number);
      gruppe.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]')[n - 1]?.focus();
    } else if (e.key === 'Enter' && wahl !== null) {
      e.preventDefault();
      e.currentTarget.closest('form')?.requestSubmit();
    }
  }

  return (
    <fieldset
      className={`flex flex-col gap-5 ${kacheln ? 'kurzwahl' : ''}`}
      disabled={gesperrt}
      aria-describedby={beschriebenVon ? `${beschriebenVon} ${id}-tasten` : `${id}-tasten`}
    >
      <legend className="sr-only" lang={legendeSprache} dir={legendeSprache ? richtung(legendeSprache) : undefined}>
        {legende}
      </legend>
      <div className={kopf && !untereinander ? TAFELPAAR : 'contents'}>
        {kopf}
        <p id={`${id}-tasten`} className="sr-only">
          {formatiere(tasten, { n: reihe.length }, ui, ziffern)}
        </p>
        <div
          ref={gruppe}
          style={wortmass(...optionen.map((o) => o.text))}
          className={`antwortreihe optionsreihe ${gross || (kopf && !untereinander) ? '' : reihe.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}
          onKeyDown={taste}
        >
          {reihe.map((i, pos) => {
            const option = optionen[i];
            if (!option) return null;
            const gewaehlt = wahl === i;
            const stand = plattenstand(gewaehlt, richtig === null ? null : i === richtig);
            const text = beschreibung?.(i);
            return (
              <Fragment key={i}>
                <label className="block cursor-pointer">
                  <input
                    type="radio"
                    name={`${id}-wahl`}
                    value={i}
                    checked={gewaehlt}
                    aria-describedby={text ? `${id}-b${i}` : undefined}
                    onChange={() => setzeWahl(i)}
                    className="peer sr-only"
                  />
                  <span className={`${OPTION} ${gross ? 'text-30' : ''} ${PLATTE[stand]}`}>
                    <Plattenstern ziffer={zahl(pos + 1, ui, ziffern)} stand={stand} />
                    <span className="plattentext">
                      {alsText ? <span>{option.text}</span> : <InhaltText inhalt={option} gross={gross} />}
                    </span>
                  </span>
                </label>
                {/* außerhalb des Labels: Beschreibung, nicht Teil des Namens */}
                {text ? (
                  <span id={`${id}-b${i}`} className="sr-only">
                    {text}
                  </span>
                ) : null}
              </Fragment>
            );
          })}
        </div>
        {fuss}
      </div>
    </fieldset>
  );
}
