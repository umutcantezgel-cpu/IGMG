'use client';

import { CloudOff, Trash2 } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { fuelle, seitenSprache, SPEICHER } from './leser-typen';

type Eintrag = { titel: string; bytes: number; zeit: number };
type Texte = { liste: string; listeGroesse: string; listeEntfernen: string };

function liesRoh(): string {
  try {
    return window.localStorage.getItem(SPEICHER.offline) ?? '';
  } catch {
    return '';
  }
}

function abonniere(neu: () => void) {
  window.addEventListener('storage', neu);
  return () => window.removeEventListener('storage', neu);
}

/**
 * Übersicht /quran: offline gespeicherte Seiten aus dem Gerät (H-O01). Vom Server kommt nichts; ohne gespeicherte
 * Seiten bleibt die Insel leer. Entfernen lädt die Speicherlogik erst bei Bedarf.
 */
export function OfflineListe({ texte }: { texte: Texte }) {
  const roh = useSyncExternalStore(abonniere, liesRoh, () => '');
  const [weg, setWeg] = useState<string[]>([]);
  let eintraege: [string, Eintrag][] = [];
  try {
    eintraege = Object.entries((roh ? JSON.parse(roh) : {}) as Record<string, Eintrag>).filter(
      ([pfad]) => pfad.startsWith('/') && !weg.includes(pfad),
    );
  } catch {
    eintraege = [];
  }
  if (!eintraege.length) return null;
  return (
    <section aria-labelledby="offline-titel" className="flex flex-col gap-4 border-t-2 border-tinte pt-5">
      <h2 id="offline-titel" className="flex items-center gap-3 text-24 leading-tight font-bold">
        <CloudOff aria-hidden className="size-7 shrink-0 text-gruen-700" />
        {texte.liste}
      </h2>
      <ul className="flex flex-col divide-y-2 divide-linie">
        {eintraege.map(([pfad, e]) => (
          <li key={pfad} className="flex items-center justify-between gap-3 py-2">
            <a
              href={pfad}
              className="flex min-h-12 min-w-0 flex-col justify-center text-20 leading-snug font-bold text-tinte underline decoration-2 underline-offset-4"
            >
              {e.titel}
              <span className="block text-18 font-normal text-tinte-2 tabular-nums">
                {fuelle(texte.listeGroesse, { mb: (e.bytes / 1e6).toLocaleString(seitenSprache(), { maximumFractionDigits: 1 }) })}
              </span>
            </a>
            <button
              type="button"
              aria-label={fuelle(texte.listeEntfernen, { titel: e.titel })}
              onClick={() =>
                void import('./offline').then(async ({ entferne }) => {
                  await entferne(pfad);
                  setWeg((w) => [...w, pfad]);
                })
              }
              className="inline-flex size-12 shrink-0 druck items-center justify-center rounded-pill border-2 border-tinte text-tinte transition duration-(--dauer-rueckmeldung) hover:bg-tinte hover:text-weiss"
            >
              <Trash2 aria-hidden className="size-5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
