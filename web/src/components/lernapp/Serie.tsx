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

/** Moscheeampel: ausgestellter Hals, bauchiger Körper, Fuß (Vorbild: emaillierte Glasampeln der Mamluken) */
const AMPEL = 'M7 20c1.5 6 6 9 6 12-5 2-8 6-8 11 0 6 5 10 10 11l-3 6h16l-3-6c5-1 10-5 10-11 0-5-3-9-8-11 0-3 4.5-6 6-12z';
/** Drei Ketten zum Aufhänger */
const KETTEN = 'M20 0v20M20 6 9 20M20 6l11 14';
/** Flamme: der Achtstern der Website */
const FLAMME = 'M20 35.5 22.5 38h3.5v3.5l2.5 2.5-2.5 2.5V50h-3.5L20 52.5 17.5 50H14v-3.5L11.5 44l2.5-2.5V38h3.5z';

/** Gerät merkt sich, an welchem Lerntag sich der heutige Stern schon gefüllt hat (B-33: einmal am Tag). */
export const SERIE_GEFUELLT = 'igmg-lernapp-serie-gefuellt';

function schonGefuellt(tag: string): boolean {
  try {
    return localStorage.getItem(SERIE_GEFUELLT) === tag;
  } catch {
    return true;
  }
}

/** Glas je Tag: Die Woche ist eine Reihe verschiedenfarbiger Ampeln (ADR 0055). */
const GLASUR = ['fill-kobalt', 'fill-gold', 'fill-tuerkis', 'fill-koralle', 'fill-gruen-700'];

/** Länge der Schnur je Tag (rem): in der Mitte der Woche hängen die Ampeln am tiefsten */
const HAENGT = [0.5, 1.5, 2.25, 2.75, 2.25, 1.5, 0.5];

/**
 * Serie „Lerntage in Folge“ als Wochenband (ADR 0043 Nr. 3, B-33; Muster `Wochenband.tsx` der Website): sieben Ampeln
 * von Montag bis Sonntag. Gelernt = farbiges Glas mit Licht, Pause und Ruhezeit = helle Linie (sie tragen die Serie), heute
 * noch offen = Linie in Gold, später = blass. Die heutige Ampel füllt sich **einmal am Tag** von unten (`stern-fuellt`, B-18), danach steht sie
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
    <div className="flex h-full flex-col-reverse justify-end gap-6 bg-gruen-950 text-weiss md:gap-8">
      <div className="flex flex-col gap-2 px-5 pb-6 md:px-8 md:pb-10">
        <p className="text-18 font-bold text-gruen-100">{texte.titel}</p>
        {wiedereinstieg ? <p className="text-18 font-bold text-gold">{texte.wiedereinstieg}</p> : null}
        <p className="font-display text-36 leading-tight font-bold md:text-48">{formatiere(texte.laenge, { n: laenge }, ui, ziffern)}</p>
        {pausetage === undefined ? null : (
          <p className="text-16 text-gruen-100">{formatiere(texte.pausetage, { n: pausetage }, ui, ziffern)}</p>
        )}
      </div>
      <ol aria-label={texte.woche} className="grid grid-cols-7 border-t-4 border-gold md:px-8">
        {woche.map((t, i) => {
          const name = tagName.format(new Date(`${t.tag}T00:00:00Z`));
          const text = zustand(t);
          const gefuellt = t.art === 'gelernt';
          const animiert = gefuellt && t.tag === heute && fuellen;
          const linie =
            t.art === 'heute' ? 'stroke-gold' : t.art === 'zukunft' ? 'stroke-gruen-700' : gefuellt ? 'stroke-gold' : 'stroke-gruen-100';
          return (
            <li key={t.tag} className="flex flex-col items-center gap-2 text-16">
              <span aria-hidden className="w-px bg-gold" style={{ height: `${HAENGT[i]}rem` }} />
              <svg
                aria-hidden
                viewBox="3 0 34 62"
                strokeWidth={1.5}
                strokeLinejoin="round"
                className="-mt-2 w-full max-w-22 overflow-visible"
              >
                <path d={KETTEN} fill="none" className="stroke-gold" strokeWidth={1} />
                <path d={AMPEL} className={`fill-gruen-950 ${linie}`} />
                {gefuellt ? <path d={AMPEL} className={`${GLASUR[i % GLASUR.length]} ${animiert ? 'stern-fuellt' : ''}`} /> : null}
                {gefuellt ? <path d={FLAMME} className="ampel-licht fill-lampe" /> : null}
              </svg>
              <span aria-hidden className={t.tag === heute ? 'font-bold' : 'text-gruen-100'}>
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
    </div>
  );
}
