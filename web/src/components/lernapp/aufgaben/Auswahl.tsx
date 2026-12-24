'use client';

import { type KeyboardEvent, useId, useMemo, useRef } from 'react';
import { auswahlReihenfolge } from '@/lib/lernapp/aufgaben/auswahl';
import { formatiere, zahl } from '@/lib/lernapp/format';
import { InhaltText } from '../InhaltText';
import type { AufgabenProps } from '../typen';
import { Loesungsfach } from './Loesungsfach';
import { OPTION, PLATTE, plattenstand, TAFELPAAR, tafelschrift, wortmass } from './optionsstil';
import { Plattenstern } from './Plattenstern';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteAuswahl as bewerte } from '@/lib/lernapp/aufgaben/auswahl';

/**
 * Übungstyp `auswahl` (PLAN §4): Radiogruppe aus echten Optionsfeldern – Pfeiltasten wählen (der Browser folgt der
 * Schreibrichtung), Ziffern 1–n wählen direkt, Enter prüft. Nach dem Prüfen: richtige Option grün mit Haken, die gewählte
 * falsche in Fehlerfarbe mit Strich; die Lösung steht zusätzlich als Text im Rückmeldeblatt. Unter der Vorgabe liegt auf der
 * Tafel ein leeres Fach, in das sich kurze Antworten legen (`Loesungsfach`).
 */
export default function Auswahl({
  aufgabe,
  texte,
  sprache,
  ziffern,
  gesperrt,
  auswertung,
  antwort,
  setzeAntwort,
}: AufgabenProps<'auswahl'>) {
  const id = useId();
  const reihe = useMemo(() => auswahlReihenfolge(aufgabe), [aufgabe]);
  const gruppe = useRef<HTMLDivElement>(null);
  const kurz = aufgabe.optionen.every((o) => o.text.length <= 24);
  const gelegt = auswertung ? aufgabe.richtig : (antwort?.wahl ?? null);

  function taste(e: KeyboardEvent<HTMLDivElement>) {
    if (gesperrt) return;
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= reihe.length) {
      e.preventDefault();
      setzeAntwort({ typ: 'auswahl', wahl: reihe[n - 1] as number });
      gruppe.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]')[n - 1]?.focus();
    } else if (e.key === 'Enter' && antwort) {
      e.preventDefault();
      e.currentTarget.closest('form')?.requestSubmit();
    }
  }

  return (
    <fieldset className="flex flex-col gap-5" disabled={gesperrt} aria-describedby={`${id}-tasten`}>
      <legend className="sr-only">{texte.auswahl.optionen}</legend>
      <div className={aufgabe.vorgabe ? TAFELPAAR : 'contents'}>
        {aufgabe.vorgabe ? (
          <div className="lerntafel worttafel">
            <p {...tafelschrift(aufgabe.vorgabe.text)}>
              <InhaltText inhalt={aufgabe.vorgabe} gross />
            </p>
            {kurz ? (
              <Loesungsfach
                im="zeile"
                wort={gelegt === null ? null : (aufgabe.optionen[gelegt]?.text ?? null)}
                stand={auswertung ? 'geloest' : gelegt === null ? 'leer' : 'gelegt'}
                sprache={aufgabe.optionen[0]?.sprache ?? sprache}
              />
            ) : null}
          </div>
        ) : null}
        <p id={`${id}-tasten`} className="sr-only">
          {formatiere(texte.auswahl.tasten, { n: reihe.length }, sprache, ziffern)}
        </p>
        <div
          ref={gruppe}
          style={wortmass(...aufgabe.optionen.map((o) => o.text))}
          className={`antwortreihe ${aufgabe.vorgabe ? '' : reihe.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}
          onKeyDown={taste}
        >
          {reihe.map((i, pos) => {
            const option = aufgabe.optionen[i];
            if (!option) return null;
            const gewaehlt = antwort?.wahl === i;
            const stand = plattenstand(gewaehlt, auswertung ? i === aufgabe.richtig : null);
            return (
              <label key={i} className="block cursor-pointer">
                <input
                  type="radio"
                  name={`${id}-wahl`}
                  value={i}
                  checked={gewaehlt}
                  onChange={() => setzeAntwort({ typ: 'auswahl', wahl: i })}
                  className="peer sr-only"
                />
                <span className={`${OPTION} ${PLATTE[stand]}`}>
                  <Plattenstern ziffer={zahl(pos + 1, sprache, ziffern)} stand={stand} />
                  <span className="plattentext">
                    <InhaltText inhalt={option} />
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}
