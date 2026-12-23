import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import type { LernwegStationAnsicht } from './Lernweg';

/**
 * Kleine Stationenwand (Kinderblatt der Eltern): dieselbe Wand wie beim Kind, in einer Zeile. Geschaffte Stufen sind gebrannte
 * Fliesen mit goldenem Stern, die laufende ist die erleuchtete Tür, die übrigen warten ungebrannt. Mehr als acht Stufen stehen
 * in zwei Reihen. Darunter Name und Stand der laufenden Stufe.
 */
export function Stufenband({
  stationen,
  aktuell,
  listenLabel,
  jetztText,
  stationText,
}: {
  stationen: LernwegStationAnsicht[];
  aktuell: number;
  listenLabel: string;
  jetztText: string;
  stationText: (nr: number) => string;
}) {
  const hier = stationen[aktuell];
  const spalten = stationen.length <= 8 ? stationen.length : Math.ceil(stationen.length / 2);
  return (
    <div className="flex flex-col gap-4">
      <ol
        aria-label={listenLabel}
        className="grid max-w-160 grid-cols-[repeat(var(--spalten),minmax(0,1fr))] gap-1"
        style={{ '--spalten': spalten } as CSSProperties}
      >
        {stationen.map((s, i) => {
          const jetzt = i === aktuell;
          const geschafft = i < aktuell || (jetzt && s.status === 'abgeschlossen');
          return (
            <li
              key={s.schluessel}
              aria-current={jetzt ? 'step' : undefined}
              data-taglicht={jetzt || geschafft || undefined}
              style={{ '--i': i } as CSSProperties}
              className={cn(
                'relative isolate grid aspect-square place-items-center',
                jetzt || geschafft ? 'wandfliese bg-gruen-950' : 'bg-gruen-50',
              )}
            >
              <span className="sr-only">{stationText(s.nr)}: </span>
              <span className="sr-only" lang={s.titelLang}>
                {s.titel}
              </span>
              <span className="sr-only">{s.statusText}</span>
              {jetzt && !geschafft ? (
                <span aria-hidden className="lichttuer bogenform zeit text-24 text-tinte md:text-36">
                  {s.nr}
                </span>
              ) : (
                <span
                  aria-hidden
                  className={cn(
                    'grid size-[78%] place-items-center zeit text-18 leading-none sternform md:text-24',
                    geschafft ? 'bg-gold text-tinte' : 'bg-gruen-100 text-tinte-2',
                  )}
                >
                  {geschafft ? <Check className="size-1/2" strokeWidth={3.5} /> : s.nr}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {hier ? (
        <p className="flex flex-col">
          <span className="text-16 font-bold text-gruen-800">{jetztText}</span>
          <span lang={hier.titelLang} className="font-display text-24 leading-tight font-bold text-pretty">
            {hier.titel}
          </span>
          <span className="text-18 text-tinte-2">{hier.statusText}</span>
        </p>
      ) : null}
    </div>
  );
}
