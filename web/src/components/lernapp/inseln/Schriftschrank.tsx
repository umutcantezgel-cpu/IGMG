'use client';

import '@/app/gestaltung/lernseiten.css';
import { RotateCcw } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { BUCHSTABEN, zeichen } from '@/lib/elifbe/alphabet';
import { formatiere } from '@/lib/lernapp/format';
import type { Oberflaeche } from '@/lib/lernapp/kurse';

/** Die Umrisse und Züge aller Buchstaben: erst, wenn es etwas zu zeigen gibt */
const Schreibweg = lazy(() => import('@/components/website/elifbe/Schreibweg').then((m) => ({ default: m.Schreibweg })));

export type SchriftschrankTexte = {
  buchstabenText: string;
  schreibweg: string;
  nochmal: string;
  /** „Der Schreibweg ist ein Vorschlag …“, wie beim Nachspuren */
  vorschlag: string;
  /** Name je Buchstabe in der Sprache der Oberfläche */
  namen: Readonly<Record<string, string>>;
};

/**
 * Buchstabenschrank mit eigenem Stand (Welle 23): Die Schubladen der Buchstaben, die in geschafften Lektionen vorkamen, stehen
 * einen Spalt offen und tragen einen goldenen Knopf. Ein Tipp zieht sie auf, und auf der Karte darüber schreibt sich der Buchstabe
 * Zug für Zug. Die übrigen Schubladen sind zu – ohne Schloss, ohne Zahl, was noch fehlt. Zuerst liegt der zuletzt
 * kennengelernte Buchstabe auf der Karte.
 */
export function Schriftschrank({
  ui,
  buchstaben,
  ueberschriftId,
  texte,
}: {
  ui: Oberflaeche;
  /** Slugs wie in `lib/elifbe`, mindestens einer */
  buchstaben: readonly string[];
  ueberschriftId: string;
  texte: SchriftschrankTexte;
}) {
  const [wahl, setWahl] = useState<string | null>(null);
  // zählt mit jedem Tipp: Derselbe Buchstabe schreibt sich noch einmal
  const [lauf, setLauf] = useState(0);
  const offen = wahl ?? buchstaben.at(-1);
  const b = BUCHSTABEN.find((x) => x.slug === offen);
  const zeige = (slug: string) => {
    setWahl(slug);
    setLauf(lauf + 1);
  };
  const name = (slug: string) => texte.namen[slug] ?? slug;

  return (
    <div className="schriftschrank">
      <p className="text-18 text-pretty">{texte.buchstabenText}</p>
      {b ? (
        <div id="schriftkarte" className="schriftkarte" data-taglicht>
          <div className="schriftkarte-bild">
            <Suspense fallback={null}>
              <Schreibweg
                key={`${b.slug}-${lauf}`}
                buchstabe={b}
                id="schriftschrank-weg"
                bild={formatiere(texte.schreibweg, { name: name(b.slug) }, ui)}
                eng
                className="size-full"
              />
            </Suspense>
          </div>
          <div className="flex min-w-0 flex-col items-start justify-center gap-3">
            <p aria-live="polite" className="font-display text-display-2 leading-none font-bold">
              {name(b.slug)}
            </p>
            <button
              type="button"
              onClick={() => zeige(b.slug)}
              className="inline-flex min-h-12 druck cursor-pointer items-center gap-2 text-start text-18 leading-tight font-bold underline decoration-2 underline-offset-4"
            >
              <RotateCcw aria-hidden className="size-5 shrink-0" />
              {texte.nochmal}
            </button>
          </div>
        </div>
      ) : null}
      <div role="group" aria-labelledby={ueberschriftId} dir="rtl" className="schriftfaecher">
        {BUCHSTABEN.map((x) => {
          const schild = (
            <span aria-hidden lang="ar" className="schriftfach-schild font-arabic">
              {zeichen(x)}
            </span>
          );
          return (
            <span key={x.slug} className="schriftfach">
              {buchstaben.includes(x.slug) ? (
                <button
                  type="button"
                  aria-pressed={x.slug === offen}
                  aria-controls="schriftkarte"
                  data-buchstabe={x.slug}
                  onClick={() => zeige(x.slug)}
                  className="schriftfach-front"
                >
                  {schild}
                  <span className="sr-only">{name(x.slug)}</span>
                </button>
              ) : (
                <span aria-hidden className="schriftfach-front">
                  {schild}
                </span>
              )}
            </span>
          );
        })}
      </div>
      <p className="text-16 text-gruen-100">{texte.vorschlag}</p>
    </div>
  );
}
