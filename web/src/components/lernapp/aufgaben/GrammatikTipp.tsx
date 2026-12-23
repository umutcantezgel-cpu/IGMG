'use client';

import { useId } from 'react';
import { richtung } from '../typen';
import { InhaltText } from '../InhaltText';
import type { AufgabenProps } from '../typen';

/** Bewertung dieses Typs (lädt mit der Komponente, `lader.ts`). */
export { bewerteGrammatikTipp as bewerte } from '@/lib/lernapp/aufgaben/auswertung/grammatik_tipp';

/**
 * Übungstyp `grammatik_tipp` (PLAN §4 „Tipps“): Karte mit Überschriften (Gliederung für Screenreader), Absätzen in der Sprache
 * der Erklärung und Beispielen in der Zielsprache. Die Karte bleibt in der Oberflächensprache („Beispiele“, „Verstanden“);
 * `lang`/`dir` stehen nur an den Teilen in anderer Sprache: an den Beispielen (`InhaltText`) und – nur wenn die Erklärung
 * nicht in der Oberflächensprache steht – an Titel, Überschriften und Absätzen (WCAG 3.1.2). Keine Bewertung: „Verstanden –
 * weiter“ führt ohne Wertung zur nächsten Aufgabe (`ueberspringe`).
 */
export default function GrammatikTipp({ aufgabe, weitere, sprache, gesperrt, ueberspringe }: AufgabenProps<'grammatik_tipp'>) {
  const t = weitere.aufgaben2.grammatikTipp;
  const id = useId();
  const erklaerung = aufgabe.sprache === sprache ? {} : { lang: aufgabe.sprache, dir: richtung(aufgabe.sprache) };
  return (
    <article aria-labelledby={`${id}-titel`} className="flex flex-1 flex-col gap-6 md:gap-10">
      <h3
        id={`${id}-titel`}
        {...erklaerung}
        className="webplatte px-5 py-10 text-30 leading-ueberschrift font-bold text-balance md:px-8 md:py-14 md:text-48"
      >
        {aufgabe.titel}
      </h3>
      {aufgabe.abschnitte.map((a, i) => (
        <section key={i} className={a.beispiele ? 'grid gap-5 lg:grid-cols-2 lg:gap-12' : 'max-w-einleitung'}>
          <div className="flex flex-col gap-4 text-pretty [--text-18:var(--text-20)]">
            {a.ueberschrift ? (
              <h4 {...erklaerung} className="text-24 font-bold md:text-30">
                {a.ueberschrift}
              </h4>
            ) : null}
            {a.absaetze.map((p, k) => (
              <p key={k} {...erklaerung} className="text-18">
                {p}
              </p>
            ))}
          </div>
          {a.beispiele ? (
            <div className="flex flex-col gap-4 bg-weiss p-5 md:p-8">
              <p className="text-16 font-bold text-tinte-2">{t.beispiele}</p>
              <ul className="flex flex-col gap-5 border-s-4 border-gold ps-5">
                {a.beispiele.map((b, k) => (
                  <li key={k} className="flex flex-col">
                    <span className="text-24 leading-snug font-bold md:text-30">
                      <InhaltText inhalt={b.ziel} gross />
                    </span>
                    {b.uebersetzung ? (
                      <span className="text-18 text-tinte-2">
                        <InhaltText inhalt={b.uebersetzung} />
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ))}
      {gesperrt ? null : (
        <button
          type="button"
          onClick={() => ueberspringe()}
          className="uebung-knopf min-h-14 druck rounded-pill bg-gruen-700 px-10 text-20 font-bold text-weiss hover:bg-gruen-800"
        >
          {t.verstanden}
        </button>
      )}
    </article>
  );
}
