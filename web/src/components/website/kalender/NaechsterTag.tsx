import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';
import { SternMarke } from './Marken';

const TAG_MS = 86_400_000;

/**
 * Der nächste besondere Tag, groß (ADR 0055): die Tage bis dahin im Stern, darunter eine Reihe mit einem Stern je Tag. Die
 * Reihe füllt immer die ganze Breite – je näher der Tag, desto größer die Sterne, am Großbild rücken sie auseinander, statt
 * weiter zu wachsen. Statisch, `heute` kommt stündlich neu.
 */
export async function NaechsterTag({
  heute,
  datum,
  titel,
  angaben,
  vorlaeufig,
}: {
  heute: string;
  datum: string;
  titel: ReactNode;
  angaben: ReactNode;
  vorlaeufig: boolean;
}) {
  const t = await getTranslations('kalender');
  const anzahl = Math.round((Date.parse(datum) - Date.parse(heute)) / TAG_MS);
  // Unter acht Tagen bleibt die Größe stehen, die Reihe wird kürzer
  const felder = Math.max(anzahl + 1, 8);
  return (
    <section
      aria-labelledby="kalender-naechster"
      className="relative isolate overflow-clip border-t-8 border-papier bg-gruen-100 text-tinte"
    >
      <div className="mx-auto grid max-w-(--container-inhalt) grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-8 px-4 pt-8 pb-6 md:gap-x-14 md:px-8 md:pt-abschnitt-klein md:pb-8">
        <p className="-ml-8 grid size-40 place-content-center justify-items-center bg-gruen-950 text-center font-display text-18 leading-tight font-bold text-weiss sternform md:ml-0 md:size-[max(18rem,var(--text-buehne)*1.94)] md:text-24 wand:text-30">
          {anzahl > 0
            ? t.rich('naechster.noch', {
                anzahl,
                z: (zahl) => (
                  <span className="relative top-1.5 block text-[3.5rem] leading-[0.95] text-gold tabular-nums md:text-buehne">{zahl}</span>
                ),
              })
            : t('naechster.heute')}
        </p>
        <div className="flex min-w-0 flex-col items-start gap-1.5 md:gap-4">
          <p className="text-18 font-bold md:text-20">{t('naechster.kennung')}</p>
          <h2 id="kalender-naechster" className="text-display-2 leading-[1.1] font-bold text-balance wrap-break-word md:text-display-1">
            {titel}
          </h2>
          <p className="max-w-text text-18 leading-snug text-pretty md:text-24 md:leading-snug">{angaben}</p>
          <p className="flex items-center gap-2 text-18 font-bold">
            <SternMarke vorlaeufig={vorlaeufig} className="size-6 text-kobalt" />
            {vorlaeufig ? t('vorlaeufig') : t('bestaetigt')}
          </p>
        </div>
      </div>
      {/* Jedes Feld ist gleich breit, der Stern darin wächst höchstens bis 3,5rem, der letzte bis 4rem */}
      <span aria-hidden className="tagesreihe relative mb-6 flex items-center" style={{ width: `${((anzahl + 1) / felder) * 100}%` }}>
        {/* Faden durch die Tage, von heute bis zum besonderen Tag */}
        <span
          className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-gruen-950/35"
          style={{ insetInline: `${(50 / (anzahl + 1)).toFixed(2)}%` }}
        />
        {Array.from({ length: anzahl + 1 }, (_, i) => (
          <span key={i} className="relative flex min-w-0 flex-1 justify-center">
            <span
              className={klassen(
                'aspect-square shrink-0 sternform',
                i === anzahl ? 'w-[min(90%,4rem)] bg-koralle' : 'w-[min(66%,3.5rem)] bg-gruen-950',
              )}
            />
          </span>
        ))}
      </span>
    </section>
  );
}
