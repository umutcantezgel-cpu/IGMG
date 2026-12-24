'use client';

import { Fragment, useId } from 'react';
import { richtung } from '../typen';
import { Beispieltafel, geuebteBuchstaben, kuendigtTafelAn } from '../Beispieltafel';
import type { AufgabenProps } from '../typen';
import { wortmass } from './optionsstil';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteGrammatikTipp as bewerte } from '@/lib/lernapp/aufgaben/auswertung/grammatik_tipp';

/**
 * Übungstyp `grammatik_tipp` (PLAN §4 „Tipps“): Karte mit Überschriften (Gliederung für Screenreader), Absätzen in der Sprache
 * der Erklärung und Beispielen in der Zielsprache auf der Tafel – dieselbe wie auf der Seite „Grammatik-Tipps“ (`TippsInsel`); am
 * Telefon steht sie vor dem Text, außer er kündigt sie mit einem Doppelpunkt an. Die Karte bleibt in der Oberflächensprache („Beispiele“, „Verstanden“);
 * `lang`/`dir` stehen nur an den Teilen in anderer Sprache: an den Beispielen (`Beispieltafel`) und – nur wenn die Erklärung
 * nicht in der Oberflächensprache steht – an Titel, Überschriften und Absätzen (WCAG 3.1.2). Keine Bewertung: „Verstanden –
 * weiter“ führt ohne Wertung zur nächsten Aufgabe (`ueberspringe`).
 */
export default function GrammatikTipp({ aufgabe, weitere, sprache, gesperrt, ueberspringe }: AufgabenProps<'grammatik_tipp'>) {
  const t = weitere.aufgaben2.grammatikTipp;
  const id = useId();
  const erklaerung = aufgabe.sprache === sprache ? {} : { lang: aufgabe.sprache, dir: richtung(aufgabe.sprache) };
  return (
    <article aria-labelledby={`${id}-titel`} className="flex flex-1 flex-col gap-6 md:gap-8">
      {aufgabe.abschnitte.map((a, i) => {
        const text = (
          <div key="text" className="flex flex-col gap-4">
            {a.ueberschrift ? (
              <h4 {...erklaerung} className="text-24 font-bold md:text-30">
                {a.ueberschrift}
              </h4>
            ) : null}
            {a.absaetze.map((p, k) => (
              <p key={k} {...erklaerung} className="text-18 text-pretty md:text-20">
                {p}
              </p>
            ))}
          </div>
        );
        const tafel = a.beispiele ? (
          <Fragment key="tafel">
            <p className="sr-only">{t.beispiele}</p>
            <Beispieltafel
              beispiele={a.beispiele.map((b) => ({ text: b.ziel.text, bedeutung: b.uebersetzung?.text }))}
              sprache={a.beispiele[0]!.ziel.sprache}
              ausgang={aufgabe.sprache}
              buchstaben={geuebteBuchstaben(aufgabe.schluessel, a.beispiele[0]!.ziel.sprache, aufgabe.titel)}
            />
          </Fragment>
        ) : null;
        return (
          <section key={i} className={a.beispiele ? 'tipp-schritt' : 'flex max-w-einleitung flex-col gap-4'}>
            {i === 0 ? (
              <h3
                id={`${id}-titel`}
                {...erklaerung}
                style={wortmass(aufgabe.titel)}
                className="tipptitel leading-ueberschrift font-bold text-balance"
              >
                {aufgabe.titel}
              </h3>
            ) : null}
            {a.ueberschrift || kuendigtTafelAn(a.absaetze.at(-1)) ? [text, tafel] : [tafel, text]}
          </section>
        );
      })}
      {gesperrt ? null : (
        <button
          type="button"
          onClick={() => ueberspringe()}
          className="uebung-knopf min-h-14 druck rounded-pill bg-gruen-950 px-10 text-20 font-bold text-weiss hover:bg-gruen-800"
        >
          {t.verstanden}
        </button>
      )}
    </article>
  );
}
