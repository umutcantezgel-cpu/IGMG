import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { type AmtszeitQuelle, amtszeitenLinie } from './amtszeiten';

/**
 * Gemeinsame Achse der Vorsitzenden (AUFTRAG 4, ADR 0055): ein Balken je Amtszeit, Länge nach Jahren, schmale Fuge an
 * jedem Wechsel; die laufende Amtszeit in Koralle. Darunter Anfangsjahr, volle Jahrzehnte (ab md) und „Heute“. Die Zeilen
 * darunter nehmen dieselbe Achse auf; ab md bleibt sie oben stehen, damit jeder Balken lesbar ist. Statisch und reines Bild (`aria-hidden`): Jede Amtszeit steht mit Jahren als Zeile.
 */
export function Amtszeiten({ liste, heuteJahr, heute }: { liste: readonly AmtszeitQuelle[]; heuteJahr: number; heute: string }) {
  const linie = amtszeitenLinie(liste, heuteJahr);
  if (!linie) return null;
  const lage = (anteil: number) => ({ left: `${anteil * 100}%` }) as CSSProperties;
  return (
    <div aria-hidden className="flex flex-col gap-3 bg-papier md:sticky md:top-0 md:z-10 md:pt-6 md:pb-2">
      <div className="relative h-4 md:h-5">
        {linie.abschnitte.map((a) => (
          <span
            key={`${a.von}-${a.bis}`}
            className="absolute inset-y-0 px-px md:px-0.5"
            style={{ ...lage(a.anfang), width: `${a.laenge * 100}%` }}
          >
            <span className={cn('block h-full rounded-pill', a.aktuell ? 'bg-koralle' : 'bg-kobalt')} />
          </span>
        ))}
      </div>
      <div className="relative h-8 zeit text-20 font-bold">
        <span className="absolute top-0 left-0">{linie.start}</span>
        {linie.jahrzehnte
          .filter((j) => j.lage > 0.08 && j.lage < 0.92)
          .map((j) => (
            <span key={j.jahr} className="absolute top-0 hidden -translate-x-1/2 font-medium text-tinte-3 md:block" style={lage(j.lage)}>
              {j.jahr}
            </span>
          ))}
        <span className="absolute top-0 right-0 text-koralle">{heute}</span>
      </div>
    </div>
  );
}
