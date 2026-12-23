import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import { Gitter } from '@/components/website/ornament/Gitter';
import { StufenStern } from '@/components/website/ornament/StufenStern';
import { cn } from '@/lib/utils';
import type { LernwegStationAnsicht } from './Lernweg';

/** Feste Plätze der freien Fliesen, damit die Wand immer rechteckig ist */
const FUELLUNG = ['bg-kobalt text-tuerkis-hell', 'bg-koralle text-gold', 'bg-tuerkis text-weiss'];

/**
 * Lernweg eines Kindes als eigene Fliesenwand (ADR 0055, B-24): Jede Station ist eine Stern-und-Kreuz-Fliese. Geschaffte
 * sind bunt glasiert, die nächste liegt groß und golden in der Wand, die übrigen warten noch ungebrannt – mit jedem
 * Schritt wird die Wand bunter. Freie Plätze füllt die persönliche Fliese. Vier Spalten auf jedem Gerät; am Telefon steht
 * die Beschreibung der nächsten Station unter der Wand.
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
  const beschreibung = hier ? (
    <>
      <span className="rounded-pill bg-gruen-950 px-4 py-1 text-16 font-bold text-weiss md:text-18 lg:max-xl:text-16">{jetztText}</span>
      <span
        lang={hier.titelLang}
        className="font-display text-24 leading-tight font-bold text-balance hyphens-auto text-tinte md:max-xl:text-20 lg:max-xl:text-18"
      >
        {hier.titel}
      </span>
      <span className="text-18 text-tinte lg:max-xl:text-16">{hier.statusText}</span>
    </>
  ) : null;
  return (
    <div className="flex flex-col gap-5">
      <ol aria-label={listenLabel} className={cn('grid grid-cols-4 gap-1 bg-weiss p-1', sechs && 'min-[140rem]:grid-cols-6')}>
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
                jetzt ? 'col-span-2 col-start-3 row-span-2 row-start-1 bg-koralle' : geschafft ? 'bg-gruen-950' : 'bg-gruen-50',
                (jetzt || geschafft) && 'wandfliese',
              )}
            >
              <StufenStern nr={jetzt ? 2 : s.nr} offen={!jetzt && !geschafft} className="absolute inset-0 -z-10 size-full">
                {jetzt || geschafft ? (
                  <span className={cn('absolute sternform', jetzt ? 'inset-[7%] bg-lampe' : 'inset-[13%] bg-weiss')} />
                ) : (
                  <span className="sr-only" />
                )}
              </StufenStern>
              {jetzt ? (
                <span className="flex size-full flex-col items-center justify-center px-[19%] text-center">
                  <span className="sr-only">{stationText(s.nr)}</span>
                  <span
                    aria-hidden
                    className="zeit text-anzeige-96 leading-none md:max-xl:text-anzeige-64 lg:max-xl:text-48 xl:text-anzeige-144"
                  >
                    {s.nr}
                  </span>
                  <span className="flex flex-col items-center gap-2 max-md:hidden lg:max-xl:gap-1">{beschreibung}</span>
                </span>
              ) : (
                <span className="flex size-full flex-col items-center justify-center text-center">
                  <span className="sr-only">{stationText(s.nr)}</span>
                  <span
                    aria-hidden
                    className={cn(
                      'zeit text-30 leading-none md:text-anzeige-64 lg:max-xl:text-48',
                      geschafft ? 'text-tinte' : 'text-tinte-2',
                    )}
                  >
                    {s.nr}
                  </span>
                  {geschafft ? <Check aria-hidden className="size-5 text-gruen-700 md:size-7" strokeWidth={3.5} /> : null}
                  <span
                    className={cn(
                      'text-16 leading-tight max-md:sr-only',
                      geschafft ? 'font-bold text-tinte max-xl:sr-only' : 'text-tinte-2',
                    )}
                  >
                    {s.statusText}
                  </span>
                  <span className="sr-only" lang={s.titelLang}>
                    {s.titel}
                  </span>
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
      <p className="flex flex-col items-start gap-2 md:hidden">{beschreibung}</p>
    </div>
  );
}
