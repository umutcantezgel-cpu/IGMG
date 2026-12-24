'use client';
'use no memo';

import { ArrowRight, Clock, Info } from 'lucide-react';
import Link from 'next/link';
import { berlinerDatum, naechstesGebet, restzeit } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type GebetszeitTag } from '@/lib/gebetszeiten/typen';
import { klassen } from '@/lib/klassen';
import { useGebetstage } from '@/lib/gebetszeiten/useGebetstage';
import type { LeisteTexte } from './LeisteLive';

/**
 * Kompakte PrayerTimesBar für Leseseiten (Sichtabnahme S-1, `/quran/[sure]`): eine Zeile „Nächstes Gebet · Name Zeit“
 * und der Weg zu allen Gebetszeiten, rechts neben den Brotkrumen (`gestaltung/kopfzeile.css`) – so steht der erste Vers auf dem
 * Telefon im ersten Bild. Gleiche Rechnung wie `LeisteLive` (Browser, zwischengespeicherte Zeiten, K-08), feste Höhe von
 * 48 px und feste Breite (kein Sprung nach dem Einhängen, K-12). Ohne Bewegung.
 */
export function LeisteKompakt({
  tage: mitgebracht,
  referenz,
  alleHref,
  texte,
}: {
  tage: GebetszeitTag[];
  referenz: string;
  alleHref: string;
  texte: LeisteTexte;
}) {
  const { jetzt, tage, bekannt } = useGebetstage(mitgebracht);
  const datum = jetzt ? berlinerDatum(jetzt) : referenz;
  const index = Math.max(
    0,
    tage.findIndex((t) => t.datum === datum),
  );
  const heute = tage[index];
  const morgen = tage[index + 1] ?? null;
  // Eine sehr alte Fassung aus dem Vorrat kennt heute nicht mehr: Dann steht keine Zeit da statt einer falschen
  if (!heute || !bekannt) return null;

  const naechstes = jetzt
    ? naechstesGebet({ datum: heute.datum, zeiten: heute }, morgen ? { datum: morgen.datum, zeiten: morgen } : null, jetzt, true)
    : null;
  const wert = naechstes ? `${texte.namen[naechstes.gebet]} ${(naechstes.morgen ? morgen : heute)?.[naechstes.gebet] ?? ''}` : '';
  /** Gleiche Breite vor und nach dem Laden: längste Form jedes Gebets */
  const platz = GEBETE.filter((g) => g !== 'gunes').map((g) => `${texte.namen[g]} 88:88`);
  const rest = naechstes ? restzeit(naechstes.restMs) : null;
  const restText = rest ? `${rest.stunden ? `${rest.stunden}${texte.dauer.std} ` : ''}${rest.minuten}${texte.dauer.min}` : '';
  const restZeile = naechstes ? (naechstes.morgen ? texte.verbleibtMorgen : texte.verbleibt).replace('{zeit}', restText) : '';
  return (
    <aside aria-label={texte.label} className="leiste-knapp bg-licht-1 text-licht-text">
      <div className="mx-auto flex min-h-12 max-w-(--container-inhalt) items-center gap-1 ps-3 pe-1 md:gap-3 md:pe-5">
        <p className="flex min-w-0 flex-1 items-center gap-1.5 text-16 whitespace-nowrap">
          <Clock aria-hidden className="size-4 shrink-0 max-md:hidden" />
          <span className="max-md:sr-only">{texte.naechstes} · </span>
          <span className="grid font-display text-18 font-semibold tabular-nums">
            {platz.map((p) => (
              <span key={p} aria-hidden className="invisible col-start-1 row-start-1 h-0">
                {p}
              </span>
            ))}
            <span className={klassen('col-start-1 row-start-1 max-md:text-end', !naechstes && 'invisible')}>{wert || '–'}</span>
          </span>
          {restZeile ? <span className="min-w-0 truncate text-licht-text-2 tabular-nums max-lg:hidden">· {restZeile}</span> : null}
        </p>
        {texte.hinweis ? (
          <span title={texte.hinweis} className="inline-flex shrink-0 items-center gap-1.5 text-16 text-licht-text-2 max-md:sr-only">
            <Info aria-hidden className="size-4" />
            <span className="max-lg:sr-only">{texte.hinweis}</span>
          </span>
        ) : null}
        <Link
          href={alleHref}
          aria-label={texte.alle}
          className="inline-flex min-h-12 min-w-12 shrink-0 druck items-center justify-center rounded-pill text-licht-text no-underline transition duration-(--dauer-rueckmeldung) hover:bg-licht-text hover:text-licht-1"
        >
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
    </aside>
  );
}
