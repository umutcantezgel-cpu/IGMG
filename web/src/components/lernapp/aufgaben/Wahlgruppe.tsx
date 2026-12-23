'use client';

import { type KeyboardEvent, type ReactNode, useId, useRef } from 'react';
import { formatiere, type Ziffern, zahl } from '@/lib/lernapp/format';
import type { UiSprache } from '../typen';
import { OPTION, OPTION_ZIFFER, optionsfarben } from './optionsstil';

export type WahlOption = { index: number; inhalt: ReactNode };

/**
 * Radiogruppe der Übungstypen aus L2-02 (Gesprächsantwort, Fragen zu Geschichte und Lesetext, Schrift-Vorkurse) wie
 * `Auswahl.tsx`: echte Optionsfelder – Pfeiltasten wählen (der Browser folgt der Schreibrichtung), Ziffern 1–n wählen
 * direkt, Enter prüft (Formular des Spielers) bzw. löst `beiEnter` aus. Nach der Prüfung: richtige Option grün, die gewählte falsche in Fehlerfarbe, beides
 * zusätzlich als Text (`markeRichtig`/`markeFalsch`, KERN 4.0 §8: Fehler nie nur als Farbe). Ist die Legende Inhalt (Frage
 * zum Text), kommt sie als Knoten mit `lang`/`dir` (z. B. `InhaltText`), damit sie mit der richtigen Stimme gelesen wird.
 */
export function Wahlgruppe({
  legende,
  tasten,
  optionen,
  gewaehlt,
  richtig,
  gesperrt,
  setze,
  beiEnter,
  sprache,
  ziffern,
  markeRichtig,
  markeFalsch,
  zweispaltig = true,
  gross = false,
}: {
  /** Name der Gruppe; Inhalt in fremder Sprache als Knoten mit `lang`/`dir` */
  legende: ReactNode;
  /** Hinweis zur Bedienung mit `{n}` (Zahl der Optionen) */
  tasten: string;
  /** Optionen in Anzeigereihenfolge; `index` ist die Stelle im Inhalt */
  optionen: readonly WahlOption[];
  gewaehlt: number | null;
  /** nach der Prüfung: Index der richtigen Option, sonst null */
  richtig: number | null;
  gesperrt: boolean;
  setze: (index: number) => void;
  /** Enter mit gewählter Option; ohne Angabe wird das Formular des Spielers abgeschickt („Prüfen“) */
  beiEnter?: () => void;
  sprache: UiSprache;
  ziffern: Ziffern;
  markeRichtig: string;
  markeFalsch: string;
  zweispaltig?: boolean;
  gross?: boolean;
}) {
  const id = useId();
  const gruppe = useRef<HTMLDivElement>(null);

  function taste(e: KeyboardEvent<HTMLDivElement>) {
    if (gesperrt) return;
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= optionen.length) {
      e.preventDefault();
      setze(optionen[n - 1]!.index);
      gruppe.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]')[n - 1]?.focus();
    } else if (e.key === 'Enter' && gewaehlt !== null) {
      e.preventDefault();
      if (beiEnter) beiEnter();
      else e.currentTarget.closest('form')?.requestSubmit();
    }
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-3" disabled={gesperrt} aria-describedby={`${id}-tasten`}>
      <legend className="sr-only">{legende}</legend>
      <p id={`${id}-tasten`} className="sr-only">
        {formatiere(tasten, { n: optionen.length }, sprache, ziffern)}
      </p>
      <div
        ref={gruppe}
        className={`antworten grid auto-rows-fr gap-3 ${zweispaltig ? (optionen.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2') : ''}`}
        onKeyDown={taste}
      >
        {optionen.map(({ index, inhalt }, pos) => {
          const ist = gewaehlt === index;
          const loest = richtig !== null && index === richtig;
          const daneben = richtig !== null && ist && !loest;
          const [platte, ziffer] = optionsfarben(ist, richtig === null ? null : loest);
          return (
            <label key={index} className="block cursor-pointer">
              <input type="radio" name={`${id}-wahl`} value={index} checked={ist} onChange={() => setze(index)} className="peer sr-only" />
              <span className={`${OPTION} ${gross ? 'font-bold' : ''} ${platte}`}>
                <span aria-hidden className={`${OPTION_ZIFFER} ${ziffer}`}>
                  {zahl(pos + 1, sprache, ziffern)}
                </span>
                <span className="min-w-0 flex-1">{inhalt}</span>
                {loest ? <span className="text-16 font-bold">{markeRichtig}</span> : null}
                {daneben ? <span className="text-16 font-bold">{markeFalsch}</span> : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
