'use client';

import { type RefObject, useState } from 'react';
import { Schreibweg } from '@/components/website/elifbe/Schreibweg';
import { buchstabeFuer, zeichen } from '@/lib/elifbe/alphabet';
import type { BuchstabeSlug } from '@/lib/lernapp/aufgaben/schrift_ar';
import type { Ziffern } from '@/lib/lernapp/format';
import type { SpielerTexte, UiSprache } from '../typen';
import { Schriftzeichen } from './Schriftzeichen';

export type BuchstabenschauProps = {
  /** Kennung der Überschrift (aria-labelledby) */
  id: string;
  titelRef: RefObject<HTMLHeadingElement | null>;
  ziele: readonly BuchstabeSlug[];
  texte: SpielerTexte;
  sprache: UiSprache;
  ziffern: Ziffern;
  onWeiter: () => void;
};

/**
 * Erst zeigen, dann fragen (Welle 23, B3): Die Buchstaben, die gleich gefragt werden, liegen als Lettern im Setzkasten, jeder
 * mit seinem Namen, von rechts nach links wie im Elifbe-Heft. Auf der Tafel schreibt sich der erste vor; ein Tipp auf einen
 * anderen schreibt diesen (B-17, bei reduzierter Bewegung fertig mit Zugpfeilen). Zählt nicht im Band und ist jederzeit
 * übersprungen: „Weiter“ steht von Anfang an da.
 */
export default function Buchstabenschau({ id, titelRef, ziele, texte, onWeiter }: BuchstabenschauProps) {
  const t = texte.aufgaben2.schriftAr;
  /** `mal`: Ein zweiter Tipp auf denselben Buchstaben schreibt ihn noch einmal */
  const [wahl, setWahl] = useState({ slug: ziele[0]!, mal: 0 });
  const b = buchstabeFuer(wahl.slug);
  return (
    <div className="buchstabenschau">
      <div className="schau-kopf">
        <h2 id={id} ref={titelRef} tabIndex={-1} className="text-24 leading-ueberschrift font-bold text-balance outline-none md:text-36">
          {t.schau}
        </h2>
        <p className="text-16 leading-snug text-pretty text-tinte-2 md:text-20">{t.schauTipp}</p>
      </div>
      <div className="lerntafel schautafel">
        {b ? (
          <Schreibweg
            key={`${wahl.slug}-${wahl.mal}`}
            buchstabe={b}
            id="schau-weg"
            bild={t.namen[wahl.slug]}
            ton="dunkel"
            eng
            className="schau-weg"
          />
        ) : null}
        <p aria-hidden className="schau-name">
          {t.namen[wahl.slug]}
        </p>
        <p className="tafelhilfe text-16 leading-snug text-balance">{t.vorschlag}</p>
      </div>
      <ul dir="rtl" className="schau-kasten" data-anzahl={ziele.length}>
        {ziele.map((slug) => {
          const x = buchstabeFuer(slug);
          return x ? (
            <li key={slug}>
              <button
                type="button"
                aria-pressed={slug === wahl.slug}
                onClick={() => setWahl({ slug, mal: wahl.mal + 1 })}
                className="schau-letter"
              >
                <span aria-hidden>
                  <Schriftzeichen text={zeichen(x)} />
                </span>
                <span dir="auto" className="schau-schild">
                  {t.namen[slug]}
                </span>
              </button>
            </li>
          ) : null;
        })}
      </ul>
      <button
        type="button"
        onClick={onWeiter}
        className="uebung-knopf min-h-14 druck rounded-pill bg-gruen-950 px-12 text-20 font-bold text-weiss hover:bg-gruen-800"
      >
        {texte.spieler.weiter}
      </button>
    </div>
  );
}
