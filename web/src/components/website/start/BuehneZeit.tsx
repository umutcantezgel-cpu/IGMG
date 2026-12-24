'use client';
'use no memo';

import '@/app/gestaltung/start.css';
import '@/app/gestaltung/torweg.css';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { klassen } from '@/lib/klassen';
import { berlinerDatum, naechstesGebet, restzeit } from '@/lib/gebetszeiten/naechstes';
import type { Gebet, GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { useGebetstage } from '@/lib/gebetszeiten/useGebetstage';
import { bogenArt, fastenZiel } from './bogenwahl';

export type BuehneZeitTexte = {
  naechstes: string;
  namen: Record<Gebet, string>;
  /** Arabische Namen der Gebete (Gestaltung neben dem Namen, `lang="ar"`) */
  arabisch: Record<Gebet, string>;
  verbleibt: string;
  verbleibtMorgen: string;
  alle: string;
  dauer: { std: string; min: string };
  hinweis: string | null;
  tageszeilen: Record<string, string>;
};

/** Ramadan-Tage im Fenster (vom Server, Datum → Fastentag) und Texte; fehlt, solange kein Ramadan im Fenster liegt. */
export type BuehneFasten = {
  tage: Record<string, number>;
  /** Fastentage des Monats (29 oder 30) */
  anzahl: number;
  /** Schalter `ramadan_vorschau` */
  vorschau: boolean;
  href: string;
  texte: {
    bisIftar: string;
    bisImsak: string;
    iftar: string;
    tag: string;
    reihe: string;
    vorschauHinweis: string;
    zeigen: string;
    zurueck: string;
    ramadan: string;
  };
};
/** Fastentag der Vorschau: die Reihe ist dann gut zur Hälfte voll */
const VORSCHAU_TAG = 17;

const WEG =
  'group inline-flex min-h-12 items-center gap-2 font-bold text-licht-text lg:max-menu:min-h-9 underline decoration-licht-linie decoration-2 underline-offset-6 hover:text-licht-text hover:decoration-licht-text';

/**
 * Nächstes Gebet als Bild der Bühne (ADR 0055): Die Uhrzeit ist das größte Zeichen der Seite. Rechnung im Browser aus den
 * zwischengespeicherten Zeiten (K-08); bis dahin stehen Platzhalter gleicher Breite (kein Sprung). Im Ramadan zählt sie
 * tagsüber bis zum Iftar und nachts bis Imsak; darunter leuchtet je Fastentag ein Stern (`fasten`). Am Telefon stehen Name und
 * Restzeit schon über dem Tor: Dort zeigt sie statt der großen Uhr die sechs Zeiten des Tages (`zeiten`, Welle 21).
 */
export function BuehneZeit({
  tage: mitgebracht,
  referenz,
  alleHref,
  texte,
  fasten,
  zeiten,
}: {
  tage: GebetszeitTag[];
  referenz: string;
  alleHref: string;
  texte: BuehneZeitTexte;
  fasten?: BuehneFasten;
  zeiten: ReactNode;
}) {
  const { jetzt, tage } = useGebetstage(mitgebracht);
  const [gewaehlt, setGewaehlt] = useState(false);
  const datum = jetzt ? berlinerDatum(jetzt) : referenz;
  const index = Math.max(
    0,
    tage.findIndex((t) => t.datum === datum),
  );
  const heute = tage[index];
  const morgen = tage[index + 1] ?? null;
  if (!heute) return null;
  const n = jetzt
    ? naechstesGebet({ datum: heute.datum, zeiten: heute }, morgen ? { datum: morgen.datum, zeiten: morgen } : null, jetzt, true)
    : null;
  const art = fasten ? bogenArt({ heute: datum, ramadan: Object.keys(fasten.tage), vorschau: fasten.vorschau, gewaehlt }) : 'tag';
  const f =
    jetzt && fasten && art !== 'tag'
      ? fastenZiel(heute, morgen, jetzt, art === 'fasten-vorschau' || Boolean(morgen && fasten.tage[morgen.datum]))
      : null;
  const fastentag = fasten && art !== 'tag' ? (fasten.tage[datum] ?? VORSCHAU_TAG) : 0;
  const ziel =
    f && fasten
      ? {
          kopf: f.art === 'iftar' ? fasten.texte.bisIftar : fasten.texte.bisImsak,
          zeit: f.zeit,
          arabisch: f.art === 'iftar' ? 'إفطار' : texte.arabisch.imsak,
          name: f.art === 'iftar' ? fasten.texte.iftar : texte.namen.imsak,
          restMs: f.restMs,
          muster: texte.verbleibt,
        }
      : n
        ? {
            kopf: texte.naechstes,
            zeit: (n.morgen ? morgen : heute)?.[n.gebet] ?? '',
            arabisch: texte.arabisch[n.gebet],
            name: texte.namen[n.gebet],
            restMs: n.restMs,
            muster: n.morgen ? texte.verbleibtMorgen : texte.verbleibt,
          }
        : null;
  // Am Telefon steht der echte Fastentag schon vor dem Tor (`FastenZeile`); hier nur, was sonst nirgends steht: die Vorschau
  const nurHier = Boolean(f) && art === 'fasten-vorschau';
  const rest = ziel ? restzeit(ziel.restMs) : null;
  const restText = rest ? `${rest.stunden ? `${rest.stunden}${texte.dauer.std} ` : ''}${rest.minuten}${texte.dauer.min}` : '–';
  return (
    <div id="buehne-gebet" className="flex flex-col gap-3">
      <p className="flex flex-wrap items-baseline gap-x-3 text-18 text-licht-text-2">
        <span className={klassen(!nurHier && 'max-md:hidden')}>{ziel?.kopf ?? texte.naechstes}</span>
        <span className="min-h-7">{texte.tageszeilen[datum] ?? ''}</span>
      </p>
      <div className="md:hidden">{zeiten}</div>
      <p className="flex flex-wrap items-end gap-x-5 gap-y-1 font-display max-md:hidden" aria-live="off">
        <span className="buehne-uhr breite-nach-muster text-ziffer font-bold tabular-nums" data-muster="88:88">
          <span>{ziel?.zeit || '––:––'}</span>
        </span>
        <span className="flex flex-col pb-1 leading-none">
          <span lang="ar" dir="rtl" className="self-start font-kufi! text-30 leading-snug! font-semibold text-licht-linie">
            {ziel?.arabisch ?? '\u00a0'}
          </span>
          <span className="text-36 leading-none font-semibold">{ziel?.name ?? '\u00a0'}</span>
        </span>
      </p>
      {fasten && fastentag ? (
        <div className={klassen('fasten-reihe flex flex-col gap-2', art === 'fasten' && 'max-md:hidden')}>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="text-20 font-bold">{fasten.texte.tag.replace('{tag}', String(fastentag))}</p>
            {art === 'fasten-vorschau' ? <p className="text-16 text-licht-text-2">{fasten.texte.vorschauHinweis}</p> : null}
          </div>
          <span
            role="img"
            aria-label={fasten.texte.reihe.replace('{tag}', String(fastentag)).replace('{anzahl}', String(fasten.anzahl))}
            className="grid w-fit grid-cols-15 gap-1 sm:grid-cols-30"
          >
            {Array.from({ length: fasten.anzahl }, (_, i) => (
              <span
                key={i}
                className={klassen(
                  'size-4.5 sternform',
                  i + 1 < fastentag && 'bg-licht-text',
                  i + 1 === fastentag && 'scale-140 bg-gold',
                  i + 1 > fastentag && 'bg-licht-text/25',
                )}
              />
            ))}
          </span>
        </div>
      ) : null}
      <p
        className={klassen(
          'flex min-h-12 flex-wrap items-center gap-x-6 gap-y-1 text-20 max-md:gap-y-0 max-md:text-18',
          !fasten && 'max-md:hidden',
        )}
      >
        <span className={klassen('tabular-nums', nurHier ? 'max-md:w-full' : 'max-md:hidden')}>
          {ziel ? ziel.muster.replace('{zeit}', restText) : '\u00a0'}
        </span>
        <Link href={fastentag && fasten ? fasten.href : alleHref} className={klassen(WEG, !fastentag && 'max-md:hidden')}>
          {fastentag && fasten ? fasten.texte.ramadan : texte.alle}
          <ArrowRight aria-hidden className="size-5 motion-safe:transition motion-safe:group-hover:translate-x-1 max-md:hidden" />
        </Link>
        {fasten?.vorschau && art !== 'fasten' ? (
          <button type="button" aria-pressed={gewaehlt} onClick={() => setGewaehlt(!gewaehlt)} className={klassen(WEG, 'cursor-pointer')}>
            {gewaehlt ? fasten.texte.zurueck : fasten.texte.zeigen}
          </button>
        ) : null}
      </p>
      {texte.hinweis ? <p className="text-16 text-licht-text-2">{texte.hinweis}</p> : null}
    </div>
  );
}
