'use client';

import { BookA } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatiere } from '@/lib/lernapp/format';
import type { Oberflaeche } from '@/lib/lernapp/kurse';
import { profilBereich } from '@/lib/lernapp/lokal/db';
import { STAND_GEAENDERT, vorhandenesProfil } from '@/lib/lernapp/oberflaeche/geraet';
import { Startbalken } from '../teppich/Startbalken';

export type VorkursLektion = { schluessel: string; titel: string };

/**
 * Anfang des Koran-Kurses (Welle 23): Solange die Bedeutungen geprüft werden, gibt es hier keine Übungen – das steht zuerst da.
 * Darunter der goldene Startbalken zur nächsten offenen Lektion des Schrift-Vorkurses: Wer die Buchstaben liest, kann mit den
 * Wortformen schon etwas anfangen. Daneben leise der Weg zum Elifbe der Website. Der Server zeigt die erste Lektion; sind alle
 * geschafft, führt der Balken in den Arabischkurs.
 */
export function KoranStart({
  ui,
  vorkurs,
  adresse,
  elifbe,
  texte,
}: {
  ui: Oberflaeche;
  /** Lektionen des Schrift-Vorkurses, der Reihe nach */
  vorkurs: readonly VorkursLektion[];
  /** Arabischkurs */
  adresse: string;
  /** Elifbe der Website */
  elifbe: string;
  texte: { zuerst: string; weiterLernen: string; elifbe: string; lektion: string; kurs: string; kursText: string };
}) {
  const [geschafft, setGeschafft] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => {
    let aktiv = true;
    const laden = () =>
      void vorhandenesProfil()
        .then(({ sp, profil }) => (profil ? sp.alle('lektionen', profilBereich(profil.id)) : []))
        .then((l) => aktiv && setGeschafft(new Set(l.map((x) => x.lektion))))
        .catch(() => aktiv && setGeschafft(new Set()));
    laden();
    window.addEventListener(STAND_GEAENDERT, laden);
    return () => {
      aktiv = false;
      window.removeEventListener(STAND_GEAENDERT, laden);
    };
  }, []);

  const i = vorkurs.findIndex((l) => !geschafft?.has(l.schluessel));
  const dran = vorkurs[i];
  return (
    <div className="teppich-buehne" data-noch-offen={geschafft ? undefined : ''}>
      <Startbalken
        anfang={
          dran
            ? {
                lektion: `${adresse}/ueben?l=${encodeURIComponent(dran.schluessel)}`,
                nummer: 1,
                zeile: `${texte.kurs} · ${formatiere(texte.lektion, { n: i + 1 }, ui)}`,
                titel: { text: texte.zuerst },
                einheit: { text: dran.titel },
              }
            : { lektion: adresse, nummer: 1, zeile: texte.kurs, titel: { text: texte.weiterLernen }, einheit: { text: texte.kursText } }
        }
        wege={
          <ul className="kurswege">
            <li>
              <a
                href={elifbe}
                className="flex min-h-12 druck items-center gap-2 border-2 border-salbei px-3 text-16 font-bold text-weiss no-underline outline-weiss hover:border-weiss hover:bg-weiss hover:text-tinte sm:gap-3 sm:px-5 sm:text-18 lg:h-full"
              >
                <BookA aria-hidden className="size-5 shrink-0" />
                {texte.elifbe}
              </a>
            </li>
          </ul>
        }
      />
    </div>
  );
}
