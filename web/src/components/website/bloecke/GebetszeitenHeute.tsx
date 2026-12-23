'use client';

import '@/app/gestaltung/bausteine.css';
import { berlinerDatum, naechstesGebet } from '@/lib/gebetszeiten/naechstes';
import { GEBETE, type Gebet, type Tageszeiten } from '@/lib/gebetszeiten/typen';
import { useJetzt } from '@/lib/zeit/useJetzt';

/**
 * Gebetszeiten des Tages (Baustein „Gebetszeiten heute“): sechs Bögen, jeder mit dem Himmel seiner Zeit (`data-licht`); der des
 * nächsten Gebets ist im Browser höher und goldgefasst. Der Server rendert den Referenztag (statisch);
 * im Browser springt die Anzeige auf das heutige Datum in Europe/Berlin, falls der Cache älter ist. Gleiche Struktur vorher
 * und nachher – kein Verschieben des Layouts (CLS). Aufzählung statt `dl`: Dort dürfte zwischen Gruppe und Begriff kein Rahmen stehen.
 */
export function GebetszeitenHeute({
  tage,
  referenz,
  namen,
  datumszeilen,
  uhrSuffix,
  naechstes,
}: {
  tage: (Tageszeiten & { datum: string })[];
  referenz: string;
  namen: Record<Gebet, string>;
  datumszeilen: Record<string, string>;
  /** „Uhr“ hinter der Zeit (nur Deutsch) */
  uhrSuffix: string | null;
  /** „Nächstes Gebet“ für Vorlesehilfen am hervorgehobenen Bogen */
  naechstes: string;
}) {
  const jetzt = useJetzt();
  const datum = jetzt ? berlinerDatum(jetzt) : referenz;
  const tag = tage.find((t) => t.datum === datum) ?? tage.find((t) => t.datum === referenz) ?? tage[0];
  if (!tag) return null;
  const folge = jetzt ? naechstesGebet({ datum: tag.datum, zeiten: tag }, null, jetzt, true)?.gebet : null;
  return (
    <>
      <p className="text-20 font-bold tabular-nums">{datumszeilen[tag.datum] ?? tag.datum}</p>
      <ul className="zeitbogen-reihe mt-4 lg:mt-0">
        {GEBETE.map((g) => (
          <li key={g} data-licht={g} data-naechstes={g === folge ? '' : undefined} className="zeitbogen">
            <div className="zeitbogen-rahmen tor-kiel">
              <div className="zeitbogen-himmel tor-kiel">
                <span className="text-16 leading-tight font-bold md:text-20">
                  {namen[g]}
                  {g === folge ? <span className="sr-only"> ({naechstes})</span> : null}
                </span>
                <span className="zeit text-30 leading-none md:text-48">
                  {tag[g]}
                  {uhrSuffix ? <span className="sr-only"> {uhrSuffix}</span> : null}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
