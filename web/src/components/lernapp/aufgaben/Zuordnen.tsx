'use client';

import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { pruefeZuordnung, vollstaendig, zuordnenReihenfolge } from '@/lib/lernapp/aufgaben/auswertung/zuordnen';
import { formatiere } from '@/lib/lernapp/format';
import { richtung, type AufgabenProps } from '../typen';
import { Erklaerung, MitEinschub } from './Erklaerung';
import { Optionsgruppe } from './Optionsgruppe';
import { wortmass } from './optionsstil';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteZuordnen as bewerte } from '@/lib/lernapp/aufgaben/auswertung/zuordnen';

/** Ab so vielen Kategorien kommt am Telefon ein Eintrag nach dem anderen */
const AB_KATEGORIEN = 4;
const amTelefon = () => window.matchMedia('(width < 48rem)').matches;

/**
 * Übungstyp `zuordnen` (Wissenskurs, PLAN §4): je Eintrag eine Radiogruppe mit den Kategorien (Legende = Eintrag mit
 * `lang`), Ziehen nie nötig (WCAG 2.5.7). „Prüfen“ erst, wenn jeder Eintrag eine Kategorie hat. Nach dem Prüfen steht je
 * Eintrag in Worten, ob er stimmt bzw. wohin er gehört – nicht nur als Farbe. Die inhaltliche Frage (`frage`, im Wissenskurs
 * immer gesetzt) steht vor den Einträgen in der Sprache der Inhalte.
 *
 * Ab vier Kategorien kommt am Telefon ein Eintrag nach dem anderen (Welle 23, B5): Er steht groß auf der Tafel, ein Tipp legt
 * ihn ab und holt den nächsten. Am Ende liegt alles in einer Übersicht, jede Zeile führt zum Ändern zurück. Dieselben
 * Radiogruppen, nur ausgeblendet (`zuordnen-einzeln` in aufgabe.css); mit den Tasten blättert erst Enter oder „Weiter“.
 */
export default function Zuordnen({
  aufgabe,
  texte,
  sprache,
  ziffern,
  gesperrt,
  auswertung,
  antwort,
  setzeAntwort,
}: AufgabenProps<'zuordnen'>) {
  const t = texte.zuordnen;
  const reihe = useMemo(() => zuordnenReihenfolge(aufgabe), [aufgabe]);
  const kategorien = useMemo(() => aufgabe.kategorien.map((text) => ({ text, sprache: aufgabe.sprache })), [aufgabe]);
  const kategorienReihe = useMemo(() => aufgabe.kategorien.map((_, i) => i), [aufgabe]);
  const [zuordnung, setZuordnung] = useState<(number | undefined)[]>(() => antwort?.zuordnung ?? []);
  const geprueft = auswertung ? pruefeZuordnung(aufgabe, antwort?.zuordnung ?? zuordnung.map((k) => k ?? -1)) : null;

  const einzeln = aufgabe.kategorien.length >= AB_KATEGORIEN;
  /** Stelle in `reihe`; danach kommt die Übersicht. Eine Rückkehr mit fertiger Antwort beginnt dort. */
  const [schritt, setSchritt] = useState(() => (antwort ? reihe.length : 0));
  const liste = useRef<HTMLDivElement>(null);
  const getippt = useRef(false);
  const gleich = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(gleich.current), []);
  const alle = vollstaendig(aufgabe, zuordnung);
  const jetzt = aufgabe.eintraege[reihe[schritt] ?? -1];
  const f = (vorlage: string, werte: Record<string, number>) => formatiere(vorlage, werte, sprache, ziffern);

  const blaettert = useRef(false);
  function zeige(stelle: number) {
    clearTimeout(gleich.current);
    blaettert.current = true;
    setSchritt(stelle);
  }
  /** Nach dem Blättern geht der Fokus mit: zum gewählten Feld des Eintrags oder zur Übersicht */
  useEffect(() => {
    const el = liste.current;
    if (!el || !blaettert.current || !amTelefon()) return;
    blaettert.current = false;
    const gruppe = el.querySelector(`[data-stelle="${schritt}"]`);
    const ziel = gruppe?.querySelector<HTMLElement>('input:checked') ?? gruppe?.querySelector<HTMLElement>('input, [tabindex]');
    ziel?.focus({ preventScroll: true });
    // Steht etwas über der Aufgabe (Hinweis „Entwurf“), rückt sie nach oben, bis alles zu sehen ist; danach bleibt sie da
    if (el.getBoundingClientRect().bottom > window.innerHeight) el.closest('.spieler')?.scrollIntoView({ block: 'start' });
  }, [schritt]);
  /** Nach der Wahl: zum nächsten Eintrag, ist alles zugeordnet, zur Übersicht */
  const danach = (neu: readonly (number | undefined)[]) => (vollstaendig(aufgabe, neu) ? reihe.length : schritt + 1);

  function waehle(eintrag: number, kategorie: number) {
    const neu = [...zuordnung];
    neu[eintrag] = kategorie;
    setZuordnung(neu);
    setzeAntwort(vollstaendig(aufgabe, neu) ? { typ: 'zuordnen', zuordnung: neu.map((k) => k ?? -1) } : null);
    if (!einzeln || !getippt.current || !amTelefon()) return;
    clearTimeout(gleich.current);
    gleich.current = setTimeout(() => zeige(danach(neu)), 380);
  }

  /** Enter blättert, statt zu prüfen */
  function taste(e: KeyboardEvent<HTMLElement>) {
    getippt.current = false;
    if (e.key !== 'Enter' || !einzeln || gesperrt || !amTelefon() || !jetzt) return;
    e.preventDefault();
    e.stopPropagation();
    if (zuordnung[reihe[schritt] ?? -1] !== undefined) zeige(danach(zuordnung));
  }
  const zeiger = (e: PointerEvent<HTMLElement>) => {
    getippt.current = true;
    // Noch einmal auf die gewählte Kategorie: weiter wie beim ersten Mal
    const feld = (e.target as Element).closest('label')?.querySelector('input');
    if (feld?.checked && einzeln && !gesperrt && amTelefon()) zeige(danach(zuordnung));
  };

  return (
    <div
      ref={liste}
      className={`flex flex-col gap-5 ${einzeln ? `zuordnen-einzeln ${aufgabe.kategorien.some((k) => k.length > 14) ? 'zuordnen-lang' : ''} ${jetzt && !auswertung ? 'zuordnen-laeuft' : 'zuordnen-uebersicht'}` : ''}`}
    >
      {aufgabe.frage ? (
        <div className="lerntafel tafel-titel">
          <p lang={aufgabe.sprache} dir={richtung(aufgabe.sprache)} className="zuordnen-frage text-20 leading-snug font-bold md:text-30">
            {aufgabe.frage}
          </p>
          {einzeln && jetzt && !auswertung ? (
            <p
              key={schritt}
              aria-hidden
              lang={aufgabe.sprache}
              dir={richtung(aufgabe.sprache)}
              style={wortmass(jetzt.text)}
              className="zuordnen-eintrag tritt-auf"
            >
              {jetzt.text}
            </p>
          ) : null}
        </div>
      ) : null}
      <ol className="schubladen">
        {reihe.map((i, stelle) => {
          const e = aufgabe.eintraege[i];
          if (!e) return null;
          const ok = geprueft?.[i];
          return (
            <li
              key={i}
              data-stelle={stelle}
              className={`schublade-fach ${einzeln && (stelle !== schritt || auswertung) ? 'schublade-zu' : ''}`}
              onKeyDownCapture={taste}
              onPointerUpCapture={zeiger}
            >
              <Optionsgruppe
                legende={e.text}
                legendeSprache={aufgabe.sprache}
                tasten={t.tasten}
                optionen={kategorien}
                reihe={kategorienReihe}
                wahl={zuordnung[i] ?? null}
                setzeWahl={(k) => waehle(i, k)}
                gesperrt={gesperrt}
                richtig={auswertung ? e.kategorie : null}
                ui={sprache}
                ziffern={ziffern}
                untereinander
                kopf={
                  <p
                    aria-hidden
                    lang={aufgabe.sprache}
                    dir={richtung(aufgabe.sprache)}
                    className="schublade-schild text-18 font-bold md:text-20"
                  >
                    {e.text}
                  </p>
                }
              />
              {geprueft ? (
                <p className={`mt-2 text-16 font-bold ${ok ? 'text-gruen-800' : 'text-fehler'}`}>
                  {ok ? (
                    t.passt
                  ) : (
                    <MitEinschub
                      vorlage={t.gehoertZu}
                      name="kategorie"
                      wert={aufgabe.kategorien[e.kategorie] ?? ''}
                      sprache={aufgabe.sprache}
                      ui={sprache}
                      ziffern={ziffern}
                    />
                  )}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
      {einzeln && jetzt && !auswertung ? (
        <div className="zuordnen-weg">
          <button type="button" disabled={!schritt} onClick={() => zeige(schritt - 1)}>
            {t.zurueck}
          </button>
          <p>{f(t.stelle, { nr: schritt + 1, anzahl: reihe.length })}</p>
          <button type="button" disabled={zuordnung[reihe[schritt] ?? -1] === undefined} onClick={() => zeige(danach(zuordnung))}>
            {t.weiter}
          </button>
        </div>
      ) : null}
      {einzeln && (!jetzt || auswertung) ? (
        <div data-stelle={reihe.length} className="zuordnen-liste">
          {auswertung ? null : (
            <p tabIndex={-1} className="text-18 leading-snug font-bold outline-none">
              {alle ? t.uebersicht : t.ordneZu}
            </p>
          )}
          <ol>
            {reihe.map((i, stelle) => {
              const e = aufgabe.eintraege[i];
              if (!e) return null;
              const gewaehlt = aufgabe.kategorien[(auswertung ? antwort?.zuordnung[i] : zuordnung[i]) ?? -1] ?? '–';
              const ok = geprueft?.[i];
              const zeile = (
                <span lang={aufgabe.sprache} dir={richtung(aufgabe.sprache)}>
                  <strong>{e.text}</strong> <span className={ok === false ? 'line-through' : undefined}>{gewaehlt}</span>
                </span>
              );
              return (
                <li key={i} className={ok === undefined ? undefined : ok ? 'zeile-passt' : 'zeile-daneben'}>
                  {auswertung ? (
                    <>
                      {zeile}
                      <p className={`text-16 font-bold ${ok ? 'text-gruen-800' : 'text-fehler'}`}>
                        {ok ? (
                          t.passt
                        ) : (
                          <MitEinschub
                            vorlage={t.gehoertZu}
                            name="kategorie"
                            wert={aufgabe.kategorien[e.kategorie] ?? ''}
                            sprache={aufgabe.sprache}
                            ui={sprache}
                            ziffern={ziffern}
                          />
                        )}
                      </p>
                    </>
                  ) : (
                    <button type="button" disabled={gesperrt} onClick={() => zeige(stelle)}>
                      {zeile}
                      <span className="zuordnen-aendern">{t.aendern}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
      {auswertung ? (
        <Erklaerung quelle={aufgabe.quelle} strittig={aufgabe.strittig} sprache={aufgabe.sprache} texte={texte.wissen} />
      ) : null}
    </div>
  );
}
