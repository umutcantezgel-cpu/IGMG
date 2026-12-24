'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ablauf, abschnittsEnde, frageReihenfolge, zeilenBis } from '@/lib/lernapp/aufgaben/auswertung/geschichte';
import { formatiere } from '@/lib/lernapp/format';
import { InhaltText, isoliert } from '../InhaltText';
import type { AufgabenProps } from '../typen';
import { Anhoeren } from '../Anhoeren';
import { wortmass } from './optionsstil';
import { Wahlgruppe } from './Wahlgruppe';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteGeschichte as bewerte } from '@/lib/lernapp/aufgaben/auswertung/geschichte';

/** der eine Schritt voran */
const VORAN = 'min-h-14 druck rounded-pill bg-gruen-950 px-5 text-20 whitespace-nowrap font-bold text-weiss hover:bg-gruen-800 md:px-10';
const KNOPF =
  'min-h-12 druck rounded-pill border-2 border-gruen-950 bg-weiss px-3 leading-tight text-18 font-bold text-gruen-950 hover:bg-gruen-950 hover:text-weiss md:px-6';

/**
 * Übungstyp `geschichte` (PLAN §4): Zeile für Zeile mit „Weiter lesen“ (der Fokus springt auf die neue Zeile, Screenreader
 * lesen sie vor), Audio je Zeile, Fragen dazwischen mit sofortiger Rückmeldung als Text (und in der Live-Region). Nach der
 * letzten Zeile gibt „Geschichte abschließen“ die ersten Antworten ab; das Rückmeldeblatt des Spielers folgt.
 *
 * Längere Geschichten (A2–B1, L4-03): Die Fragen teilen die Geschichte in Abschnitte. „Bis zur nächsten Frage lesen“ (bzw.
 * „Bis zum Ende lesen“) deckt den Rest des Abschnitts auf einmal auf; der Fokus springt dann auf die erste neue Zeile, damit
 * Screenreader von dort weiterlesen. Der Stand „Zeile n von m“ steht als Text daneben (statisch, ohne Zählbewegung).
 */
export default function Geschichte({
  aufgabe,
  weitere,
  sprache,
  ziffern,
  gesperrt,
  auswertung,
  gibAb,
  melde,
  optionen,
}: AufgabenProps<'geschichte'>) {
  const t = weitere.aufgaben2;
  const a = weitere.ansichten.geschichte;
  const schritte = useMemo(() => ablauf(aufgabe), [aufgabe]);
  const [pos, setPos] = useState(0);
  /** Schritt, auf den der Fokus nach dem Aufdecken springt (der erste neu aufgedeckte) */
  const [fokus, setFokus] = useState(0);
  const [wahl, setWahl] = useState<number | null>(null);
  const [wahlen, setWahlen] = useState<(number | null)[]>(() => aufgabe.fragen.map(() => null));
  const neu = useRef<HTMLLIElement>(null);
  const erster = useRef(true);

  useEffect(() => {
    if (erster.current) {
      erster.current = false;
      return;
    }
    neu.current?.focus();
  }, [pos]);

  const aktuell = schritte[pos];
  const offeneFrage = aktuell?.art === 'frage' && wahlen[aktuell.index] == null;
  const amEnde = pos >= schritte.length - 1 && !offeneFrage;
  const sprung = abschnittsEnde(schritte, pos);
  const gelesen = zeilenBis(schritte, pos);

  function pruefeFrage() {
    if (aktuell?.art !== 'frage' || wahl === null) return;
    const f = aufgabe.fragen[aktuell.index]!;
    setWahlen((w) => w.map((x, i) => (i === aktuell.index ? wahl : x)));
    melde(
      wahl === f.richtig
        ? t.geschichte.richtig
        : formatiere(t.geschichte.falsch, { loesung: isoliert(f.optionen[f.richtig]?.text ?? '') }, sprache, ziffern),
    );
    setWahl(null);
  }

  function weiter(bis = pos + 1) {
    melde('');
    setFokus(pos + 1);
    setPos(Math.min(bis, schritte.length - 1));
  }

  function abschliessen() {
    gibAb({ typ: 'geschichte', wahlen: wahlen.map((w) => w ?? -1) });
  }

  return (
    <div className="flex flex-1 flex-col">
      {aufgabe.titel ? (
        <p className="lerntafel tafel-titel text-30 leading-ueberschrift font-bold text-balance md:text-48">
          <InhaltText inhalt={aufgabe.titel} />
        </p>
      ) : null}
      <div className="handschrift">
        <ol className="flex flex-col gap-4 md:gap-6">
          {schritte.slice(0, pos + 1).map((s, i) => {
            const letzte = i === pos;
            const ziel = i === fokus ? neu : undefined;
            if (s.art === 'zeile') {
              const z = aufgabe.zeilen[s.index]!;
              return (
                <li
                  key={`z${s.index}`}
                  ref={ziel}
                  tabIndex={-1}
                  className={`zeile ${letzte ? 'lerntafel tafel-text zeile-jetzt' : 'zeile-alt'}`}
                >
                  {z.sprecher ? (
                    <span className={`person person-${z.sprecher} text-16 font-bold ${letzte ? '' : 'text-tinte-2'}`}>
                      {t.gemeinsam.person[z.sprecher]}
                    </span>
                  ) : null}
                  <span className={letzte ? 'text-24 leading-snug font-bold md:text-30' : 'text-18 leading-snug md:text-24'}>
                    <InhaltText inhalt={z.zeile} gross />
                  </span>
                  <Anhoeren audio={z.zeile.audio} texte={t.gemeinsam} aus={!optionen.hoeren} />
                  {z.uebersetzung ? (
                    <details className="text-16 md:text-18">
                      <summary
                        className={`min-h-12 cursor-pointer py-3 text-16 font-bold ${letzte ? 'text-weiss outline-weiss' : 'text-gruen-800'}`}
                      >
                        {t.gemeinsam.uebersetzung}
                      </summary>
                      <InhaltText inhalt={z.uebersetzung} />
                    </details>
                  ) : null}
                </li>
              );
            }
            const f = aufgabe.fragen[s.index]!;
            const beantwortet = wahlen[s.index];
            const reihe = frageReihenfolge(aufgabe, s.index);
            return (
              <li key={`f${s.index}`} ref={ziel} tabIndex={-1} className="flex scroll-mb-28 flex-col gap-4 outline-none">
                <p className="lerntafel tafel-titel text-20 leading-snug font-bold md:text-30">
                  {t.geschichte.frage}: <InhaltText inhalt={f.frage} />
                </p>
                <Wahlgruppe
                  legende={<InhaltText inhalt={f.frage} />}
                  tasten={t.gemeinsam.tasten}
                  optionen={reihe.map((k) => ({ index: k, inhalt: <InhaltText inhalt={f.optionen[k]!} /> }))}
                  gewaehlt={beantwortet ?? (letzte ? wahl : null)}
                  richtig={beantwortet != null ? f.richtig : null}
                  gesperrt={gesperrt || beantwortet != null}
                  setze={setWahl}
                  beiEnter={pruefeFrage}
                  sprache={sprache}
                  ziffern={ziffern}
                  markeRichtig={t.gemeinsam.richtigeAntwort}
                  markeFalsch={t.gemeinsam.deineAntwort}
                  mass={wortmass(...f.optionen.map((o) => o.text))}
                />
                {beantwortet != null ? (
                  <p className={`text-18 font-bold ${beantwortet === f.richtig ? 'text-gruen-800' : 'text-fehler'}`}>
                    {beantwortet === f.richtig
                      ? t.geschichte.richtig
                      : formatiere(t.geschichte.falsch, { loesung: isoliert(f.optionen[f.richtig]?.text ?? '') }, sprache, ziffern)}
                  </p>
                ) : letzte && !gesperrt ? (
                  <button
                    type="button"
                    onClick={pruefeFrage}
                    disabled={wahl === null}
                    className={`${VORAN} uebung-knopf disabled:bg-linie disabled:text-tinte-2`}
                  >
                    {t.geschichte.fragePruefen}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ol>
        {aufgabe.zeilen.length > 1 ? (
          <p className="text-center text-16 text-tinte-2">
            {formatiere(a.stand, { n: gelesen, gesamt: aufgabe.zeilen.length }, sprache, ziffern)}
          </p>
        ) : null}
      </div>
      {gesperrt || auswertung ? null : offeneFrage ? null : amEnde ? (
        <div className="mt-auto flex flex-col gap-3 pt-6 max-md:contents">
          <p className="mt-6 text-18 md:mt-0">{t.geschichte.fertig}</p>
          <button type="button" onClick={abschliessen} className={`${VORAN} uebung-knopf`}>
            {t.geschichte.abschliessen}
          </button>
        </div>
      ) : (
        <div className="uebung-knopf flex gap-3 bg-papier max-md:*:flex-auto md:mt-6">
          <button type="button" onClick={() => weiter()} className={VORAN}>
            {t.geschichte.weiterLesen}
          </button>
          {sprung > pos + 1 ? (
            <button type="button" onClick={() => weiter(sprung)} className={KNOPF}>
              {schritte[sprung]?.art === 'frage' ? a.bisZurFrage : a.bisZumEnde}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
