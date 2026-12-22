'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { berlinerDatum, naechstesGebet, restzeit } from '@/lib/gebetszeiten/naechstes';
import type { Gebet, GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { useJetzt } from '@/lib/zeit/useJetzt';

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

/**
 * Nächstes Gebet als Bild der Bühne (ADR 0055): Die Uhrzeit ist das größte Zeichen der Seite. Rechnung im Browser aus den
 * zwischengespeicherten Zeiten (K-08); bis dahin stehen Platzhalter gleicher Breite (kein Sprung).
 */
export function BuehneZeit({
  tage,
  referenz,
  alleHref,
  texte,
}: {
  tage: GebetszeitTag[];
  referenz: string;
  alleHref: string;
  texte: BuehneZeitTexte;
}) {
  const jetzt = useJetzt();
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
  const rest = n ? restzeit(n.restMs) : null;
  const restText = rest ? `${rest.stunden ? `${rest.stunden}${texte.dauer.std} ` : ''}${rest.minuten}${texte.dauer.min}` : '–';
  const zeit = n ? ((n.morgen ? morgen : heute)?.[n.gebet] ?? '') : '';
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap items-baseline gap-x-3 text-18 text-licht-text-2">
        <span>{texte.naechstes}</span>
        <span className="min-h-7">{texte.tageszeilen[datum] ?? ''}</span>
      </p>
      <p className="flex flex-wrap items-end gap-x-5 gap-y-1 font-display" aria-live="off">
        <span className="breite-nach-muster text-ziffer font-bold tabular-nums" data-muster="88:88">
          <span>{zeit || '––:––'}</span>
        </span>
        <span className="flex flex-col pb-1 leading-none">
          <span lang="ar" dir="rtl" className="self-start font-kufi! text-30 leading-snug! font-semibold text-licht-linie">
            {n ? texte.arabisch[n.gebet] : '\u00a0'}
          </span>
          <span className="text-36 leading-none font-semibold">{n ? texte.namen[n.gebet] : '\u00a0'}</span>
        </span>
      </p>
      <p className="flex min-h-12 flex-wrap items-center gap-x-6 gap-y-1 text-20">
        <span className="tabular-nums">
          {n ? (n.morgen ? texte.verbleibtMorgen : texte.verbleibt).replace('{zeit}', restText) : '\u00a0'}
        </span>
        <Link
          href={alleHref}
          className="group inline-flex min-h-12 items-center gap-2 font-bold text-licht-text underline decoration-licht-linie decoration-2 underline-offset-6 hover:text-licht-text hover:decoration-licht-text"
        >
          {texte.alle}
          <ArrowRight aria-hidden className="size-5 motion-safe:transition motion-safe:group-hover:translate-x-1" />
        </Link>
      </p>
      {texte.hinweis ? <p className="text-16 text-licht-text-2">{texte.hinweis}</p> : null}
    </div>
  );
}
