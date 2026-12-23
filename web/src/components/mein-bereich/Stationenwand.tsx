import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Gitter } from '@/components/website/ornament/Gitter';
import { StufenStern } from '@/components/website/ornament/StufenStern';
import { cn } from '@/lib/utils';
import type { LernwegStationAnsicht } from './Lernweg';

/** Feste Plätze der freien Fliesen, damit die Wand immer rechteckig ist */
const FUELLUNG = ['bg-gruen-800 text-gold', 'bg-gruen-700 text-minze', 'bg-salbei text-weiss'];

/**
 * Lernweg eines Kindes als eigene Fliesenwand (ADR 0055, B-24) auf Tannengrün: Jede Station ist eine Stern-und-Kreuz-Fliese.
 * Geschaffte sind bunt glasiert, die laufende ist eine große offene Tür, aus der Licht fällt, die übrigen schlafen noch im
 * Dunkeln – mit jedem Schritt wird die Wand heller. Freie Plätze füllt die persönliche Fliese. Vier Spalten auf jedem Gerät;
 * Name und Stand der laufenden Station stehen unter der Wand.
 */
export function Stationenwand({
  stationen,
  aktuell,
  listenLabel,
  jetztText,
  stationText,
  kennungKonto,
}: {
  stationen: LernwegStationAnsicht[];
  aktuell: number;
  listenLabel: string;
  jetztText: string;
  stationText: (nr: number) => string;
  kennungKonto: string;
}) {
  const frei = (4 - ((stationen.length + 3) % 4)) % 4;
  // Sehr breite Bildschirme: sechs Spalten, wenn die Wand damit rechteckig bleibt
  const sechs = (stationen.length + 3 + frei) % 6 === 0;
  const hier = stationen[aktuell];
  return (
    <div className="flex flex-col gap-4">
      <ol aria-label={listenLabel} className={cn('grid grid-cols-4 gap-1', sechs && 'min-[140rem]:grid-cols-6')}>
        {stationen.map((s, i) => {
          const geschafft = i < aktuell || (i === aktuell && s.status === 'abgeschlossen');
          const jetzt = i === aktuell;
          return (
            <li
              key={s.schluessel}
              aria-current={jetzt ? 'step' : undefined}
              data-taglicht={jetzt || geschafft || undefined}
              style={{ '--i': i } as CSSProperties}
              className={cn(
                'relative isolate aspect-square min-w-0',
                jetzt ? 'lichtwand col-span-2 col-start-3 row-span-2 row-start-1' : geschafft ? 'bg-gruen-800' : 'bg-zypresse',
                (jetzt || geschafft) && 'wandfliese',
              )}
            >
              <span className="sr-only">{stationText(s.nr)}: </span>
              <span className="sr-only" lang={s.titelLang}>
                {s.titel}
              </span>
              <span className="sr-only">{s.statusText}</span>
              {jetzt ? (
                <span aria-hidden className="lichttuer bogenform zeit text-anzeige-96 text-tinte md:text-anzeige-144">
                  {s.nr}
                </span>
              ) : geschafft ? (
                <StufenStern nr={s.nr} className="absolute inset-0 size-full">
                  <span
                    aria-hidden
                    className="absolute inset-[13%] flex flex-col items-center justify-center bg-weiss zeit text-30 leading-none text-tinte sternform md:text-anzeige-64 md:max-xl:text-48"
                  >
                    {s.nr}
                    <Check className="size-5 text-gruen-700 md:size-7" strokeWidth={3.5} />
                  </span>
                </StufenStern>
              ) : (
                <span
                  aria-hidden
                  className="absolute inset-[9%] grid place-items-center bg-gruen-800 zeit text-24 leading-none text-minze sternform md:text-48"
                >
                  {s.nr}
                </span>
              )}
            </li>
          );
        })}
        {Array.from({ length: frei }, (_, i) => (
          <li key={`frei-${i}`} role="presentation" aria-hidden className={cn('relative aspect-square overflow-clip', FUELLUNG[i])}>
            {i === frei - 1 ? (
              <Fliese kennung={kennungKonto} ausschnitt={300} className="size-full" />
            ) : (
              <Gitter art="acht" groesse={96} winkel={67.5} strich={2.4} className="absolute inset-0 size-full opacity-70" />
            )}
          </li>
        ))}
      </ol>
      {hier ? (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <span className="rounded-pill bg-gold px-4 py-1 text-16 font-bold text-tinte md:text-18">{jetztText}</span>
          <span className="text-18 text-minze md:text-20">{hier.statusText}</span>
          <span
            lang={hier.titelLang}
            className="basis-full font-display text-24 leading-tight font-bold text-balance hyphens-auto md:text-30"
          >
            {hier.titel}
          </span>
        </p>
      ) : null}
    </div>
  );
}
