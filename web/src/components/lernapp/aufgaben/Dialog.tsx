'use client';

import { useMemo } from 'react';
import { antwortSprecher, dialogReihenfolge } from '@/lib/lernapp/aufgaben/auswertung/dialog';
import { formatiere } from '@/lib/lernapp/format';
import { InhaltText } from '../InhaltText';
import { richtung, type AufgabenProps } from '../typen';
import { Anhoeren } from '../Anhoeren';
import { TAFELPAAR, wortmass } from './optionsstil';
import { Wahlgruppe } from './Wahlgruppe';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteDialog as bewerte } from '@/lib/lernapp/aufgaben/auswertung/dialog';

/**
 * Übungstyp `dialog` (PLAN §4): Gesprächsverlauf als geordnete Liste (Person A am Anfang der Zeile, Person B am Ende –
 * gespiegelt in RTL), jede Zeile in ihrer Sprache, optional mit Audio und aufklappbarer Übersetzung; am Ende eine leere Sprechblase, in
 * die sich die Antwort legt. Darunter die Antworten
 * als Radiogruppe; „Prüfen“ kommt vom Spieler.
 */
export default function Dialog({
  aufgabe,
  weitere,
  sprache,
  ziffern,
  gesperrt,
  auswertung,
  antwort,
  setzeAntwort,
  optionen,
}: AufgabenProps<'dialog'>) {
  const t = weitere.aufgaben2;
  const reihe = useMemo(() => dialogReihenfolge(aufgabe), [aufgabe]);
  const person = (s: 'a' | 'b' | 'c') => t.gemeinsam.person[s];
  const gelegt = auswertung ? aufgabe.richtig : (antwort?.wahl ?? null);
  const eigene = gelegt === null ? null : aufgabe.optionen[gelegt];
  return (
    <div className={TAFELPAAR}>
      <div className="lerntafel gespraechstafel">
        <ol aria-label={t.dialog.verlauf} className="gespraech">
          {aufgabe.verlauf.map((z, i) => (
            <li key={i} className={`blase ${z.sprecher === 'a' ? 'blase-a' : 'blase-b'}`}>
              <span className={`person person-${z.sprecher} text-16 font-bold text-tinte-2`}>{person(z.sprecher)}</span>
              <span className="text-20 leading-snug font-bold md:text-30">
                <InhaltText inhalt={z.zeile} gross />
              </span>
              <Anhoeren audio={z.zeile.audio} texte={t.gemeinsam} aus={!optionen.hoeren} />
              {z.uebersetzung ? (
                <details className="text-16 md:text-18">
                  <summary className="min-h-11 cursor-pointer py-2 text-16 font-bold text-gruen-800">{t.gemeinsam.uebersetzung}</summary>
                  <InhaltText inhalt={z.uebersetzung} />
                </details>
              ) : null}
            </li>
          ))}
        </ol>
        {/* nur zum Ansehen: die Antwort steht in der Radiogruppe und in der Live-Region */}
        <span
          aria-hidden
          key={auswertung ? 'geloest' : 'offen'}
          className={`blase ${antwortSprecher(aufgabe) === 'a' ? 'blase-a' : 'blase-b'} antwortblase text-20 leading-snug font-bold md:text-30 ${eigene ? 'antwortblase-gelegt' : ''} ${auswertung ? 'antwortblase-geloest' : ''}`}
        >
          {eigene ? (
            <span>
              <bdi
                lang={eigene.sprache}
                dir={richtung(eigene.sprache)}
                data-wort={eigene.text}
                className={`antwortwort ${eigene.sprache === 'ar' ? 'font-arabic' : ''}`}
              />
            </span>
          ) : null}
        </span>
      </div>
      <div className="hand flex flex-col gap-3">
        <p className="text-18 font-bold">
          {formatiere(t.dialog.duAntwortest, { person: person(antwortSprecher(aufgabe)) }, sprache, ziffern)}
        </p>
        <Wahlgruppe
          legende={t.dialog.antworten}
          tasten={t.gemeinsam.tasten}
          optionen={reihe.map((i) => ({ index: i, inhalt: <InhaltText inhalt={aufgabe.optionen[i]!} /> }))}
          gewaehlt={antwort?.wahl ?? null}
          richtig={auswertung ? aufgabe.richtig : null}
          gesperrt={gesperrt}
          setze={(wahl) => setzeAntwort({ typ: 'dialog', wahl })}
          sprache={sprache}
          ziffern={ziffern}
          markeRichtig={t.gemeinsam.richtigeAntwort}
          markeFalsch={t.gemeinsam.deineAntwort}
          zweispaltig={false}
          mass={wortmass(...aufgabe.optionen.map((o) => o.text))}
        />
      </div>
    </div>
  );
}
