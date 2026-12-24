'use client';

import '@/app/gestaltung/start.css';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { berlinerDatum, restzeit } from '@/lib/gebetszeiten/naechstes';
import type { GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { useGebetstage } from '@/lib/gebetszeiten/useGebetstage';
import { klassen } from '@/lib/klassen';
import { bogenArt, fastenZiel, leisteZaehltMit } from './bogenwahl';
import type { BuehneFasten } from './BuehneZeit';

/**
 * Ramadan am Telefon: Unter dem nächsten Gebet steht noch vor dem Tor, worauf der Tag zuläuft (tagsüber das Iftar, nachts Imsak),
 * davor der Fastentag im Stern, darunter der Monat als feine Sternreihe. Was die Gebetsleiste darüber gerade selbst sagt, steht
 * hier nicht noch einmal: vor dem Iftar entfällt die Restzeit, nach Yatsı steht statt Imsak der Fastentag da. Führt zur
 * Imsakiye. Ohne JavaScript, vor dem Rechnen und nach dem letzten Iftar bleibt der Platz frei (kein Sprung), außerhalb des
 * Ramadan steht nichts da.
 */
export function FastenZeile({
  tage: mitgebracht,
  referenz,
  fasten,
  imsak,
  dauer,
}: {
  tage: GebetszeitTag[];
  referenz: string;
  fasten: BuehneFasten;
  imsak: string;
  dauer: { std: string; min: string };
}) {
  const { jetzt, tage } = useGebetstage(mitgebracht);
  const datum = jetzt ? berlinerDatum(jetzt) : referenz;
  if (bogenArt({ heute: datum, ramadan: Object.keys(fasten.tage), vorschau: false, gewaehlt: false }) !== 'fasten') return null;
  const i = tage.findIndex((t) => t.datum === datum);
  const heute = tage[i];
  const morgen = tage[i + 1] ?? null;
  const ziel = jetzt && heute ? fastenZiel(heute, morgen, jetzt, Boolean(morgen && fasten.tage[morgen.datum])) : null;
  const doppelt = Boolean(ziel && jetzt && heute && leisteZaehltMit(ziel, heute, morgen, jetzt));
  const rest = ziel ? restzeit(ziel.restMs) : null;
  const heuteNr = fasten.tage[datum];
  const tag = fasten.texte.tag.replace('{tag}', String(heuteNr));
  const nurTag = doppelt && ziel?.art === 'imsak';
  return (
    <div className="relative z-1 min-h-13 md:hidden">
      {ziel && rest ? (
        <Link
          href={fasten.href}
          className="flex min-h-13 druck items-center gap-3 text-licht-text no-underline hover:text-licht-text gross:flex-wrap"
        >
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center bg-gold font-display text-18 font-bold text-(--tag-gruen-950) tabular-nums sternform"
          >
            {heuteNr}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="fasten-worte flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 leading-none tabular-nums">
              {nurTag ? null : <span className="sr-only">{tag}. </span>}
              <span className="font-display text-(length:--wort) font-semibold whitespace-nowrap">
                {nurTag ? tag : `${ziel.art === 'iftar' ? fasten.texte.iftar : imsak} · ${ziel.zeit}`}
              </span>
              {doppelt ? null : (
                <span className="text-(length:--rest) whitespace-nowrap text-licht-text-2">
                  {`${rest.stunden ? `${rest.stunden}${dauer.std} ` : ''}${rest.minuten}${dauer.min}`}
                </span>
              )}
            </span>
            <span aria-hidden className="fasten-punkte" style={{ '--n': fasten.anzahl } as CSSProperties}>
              {Array.from({ length: fasten.anzahl }, (_, k) => (
                <span
                  key={k}
                  className={klassen(
                    'aspect-square sternform',
                    k + 1 < heuteNr && 'bg-licht-text',
                    k + 1 === heuteNr && 'bg-gold',
                    k + 1 > heuteNr && 'bg-licht-text/25',
                  )}
                />
              ))}
            </span>
          </span>
        </Link>
      ) : null}
    </div>
  );
}
