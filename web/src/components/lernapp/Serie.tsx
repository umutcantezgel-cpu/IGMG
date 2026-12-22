'use client';

import { useEffect, useState } from 'react';
import type { WochenTag } from '@/lib/lernapp/ereignisse/serie';
import { formatiere, intlSprache, type Ziffern } from '@/lib/lernapp/format';
import type { Oberflaeche } from '@/lib/lernapp/kurse';

export type SerieTexte = {
  titel: string;
  laenge: string;
  woche: string;
  gelernt: string;
  pause: string;
  ruhe: string;
  heute: string;
  offen: string;
  wiedereinstieg: string;
  pausetage: string;
};

const STERN = 'M12 3.5 14.5 6H18v3.5l2.5 2.5-2.5 2.5V18h-3.5L12 20.5 9.5 18H6v-3.5L3.5 12 6 9.5V6h3.5z';

/** Gerät merkt sich, an welchem Lerntag sich der heutige Stern schon gefüllt hat (B-33: einmal am Tag). */
export const SERIE_GEFUELLT = 'igmg-lernapp-serie-gefuellt';

function schonGefuellt(tag: string): boolean {
  try {
    return localStorage.getItem(SERIE_GEFUELLT) === tag;
  } catch {
    return true;
  }
}

/** Glasur je Tag: Die Woche ist eine Reihe verschiedenfarbiger Fliesen (ADR 0055). */
const GLASUR = ['fill-kobalt', 'fill-gold', 'fill-tuerkis', 'fill-koralle', 'fill-gruen-700'];

/**
 * Serie „Lerntage in Folge“ als Wochenband (ADR 0043 Nr. 3, B-33; Muster `Wochenband.tsx` der Website): sieben Achtsterne
 * von Montag bis Sonntag. Gelernt = gefüllt, Pause und Ruhezeit = Linie (sie tragen die Serie), heute noch offen = Linie
 * in Grün, später = blass. Der heutige Stern füllt sich **einmal am Tag** von unten (`stern-fuellt`, B-18), danach steht er
 * gefüllt; reduziert sofort gefüllt. Jeder Tag hat seinen Zustand als Text; die Zahl steht statisch, nie „verloren“.
 * Nach einer längeren Pause grüßt ein freundlicher Wiedereinstieg (ADR 0043 Nr. 3), darunter steht, wie viele Pausetage je
 * Woche die Serie tragen (Einstellung 0–3) – ohne Alarm und ohne Vorwurf.
 */
export function Serie({
  laenge,
  woche,
  heute,
  texte,
  ui,
  ziffern,
  wiedereinstieg = false,
  pausetage,
}: {
  laenge: number;
  woche: readonly WochenTag[];
  /** heutiger Lerntag `JJJJ-MM-TT` */
  heute: string;
  texte: SerieTexte;
  ui: Oberflaeche;
  ziffern: Ziffern;
  /** nach mindestens `WIEDEREINSTIEG_TAGE` Tagen ohne Lernen (serie.ts) */
  wiedereinstieg?: boolean;
  /** automatische Pausetage je Woche (Hinweis unter dem Band) */
  pausetage?: number;
}) {
  const heuteGelernt = woche.some((t) => t.tag === heute && t.art === 'gelernt');
  // nur im Browser eingehängt (der Server kennt den Stand des Geräts nicht): gleich beim ersten Zeichnen entscheiden
  const [fuellen] = useState(() => heuteGelernt && !schonGefuellt(heute));
  useEffect(() => {
    if (!fuellen) return;
    try {
      localStorage.setItem(SERIE_GEFUELLT, heute);
    } catch {
      // ohne Speicher füllt sich der Stern beim nächsten Besuch noch einmal – kein Schaden
    }
  }, [fuellen, heute]);
  const tagName = new Intl.DateTimeFormat(intlSprache(ui, ziffern), { weekday: 'short', timeZone: 'UTC' });
  const zustand = (t: WochenTag) =>
    t.art === 'gelernt'
      ? texte.gelernt
      : t.art === 'pause'
        ? texte.pause
        : t.art === 'ruhe'
          ? texte.ruhe
          : t.art === 'heute'
            ? texte.offen
            : null;

  return (
    <div className="flex flex-col gap-3 border-t-2 border-tinte pt-4">
      <p className="font-bold">{texte.titel}</p>
      {wiedereinstieg ? <p className="text-16 font-bold text-gruen-800">{texte.wiedereinstieg}</p> : null}
      <p className="font-display text-30 leading-tight font-bold">{formatiere(texte.laenge, { n: laenge }, ui, ziffern)}</p>
      <ol aria-label={texte.woche} className="grid max-w-140 grid-cols-7 gap-1 md:gap-3">
        {woche.map((t, i) => {
          const name = tagName.format(new Date(`${t.tag}T00:00:00Z`));
          const text = zustand(t);
          const gefuellt = t.art === 'gelernt';
          const animiert = gefuellt && t.tag === heute && fuellen;
          const linie =
            t.art === 'heute' ? 'stroke-gruen-700' : t.art === 'zukunft' ? 'stroke-linie' : gefuellt ? 'stroke-none' : 'stroke-tinte-3';
          return (
            <li key={t.tag} className="flex flex-col items-center gap-1 text-16">
              <svg aria-hidden viewBox="2.5 2.5 19 19" className="size-10 overflow-visible md:size-14">
                <path d={STERN} className={`fill-weiss ${linie}`} strokeWidth={1.5} strokeLinejoin="round" />
                {gefuellt ? <path d={STERN} className={`${GLASUR[i % GLASUR.length]} ${animiert ? 'stern-fuellt' : ''}`} /> : null}
              </svg>
              <span aria-hidden className={t.tag === heute ? 'font-bold' : 'text-tinte-2'}>
                {name}
              </span>
              <span className="sr-only">
                {name}
                {t.tag === heute ? ` (${texte.heute})` : ''}
                {text ? `: ${text}` : ''}
              </span>
            </li>
          );
        })}
      </ol>
      {pausetage === undefined ? null : (
        <p className="text-16 text-tinte-2">{formatiere(texte.pausetage, { n: pausetage }, ui, ziffern)}</p>
      )}
    </div>
  );
}
