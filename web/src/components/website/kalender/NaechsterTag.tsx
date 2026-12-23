import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { SternMarke } from './Marken';

const TAG_MS = 86_400_000;
/** Achtstern (Umriss wie `--achtstern`) in einem Feld von 24 Einheiten, 16 breit */
const STERN = 'm0-8 2.34 2.34h3.32v3.32L8 0 5.66 2.34v3.32H2.34L0 8-2.34 5.66h-3.32V2.34L-8 0l2.34-2.34v-3.32h3.32z';

/**
 * Der nächste besondere Tag, groß (ADR 0055): die Tage bis dahin im Stern, darunter eine Reihe mit einem Stern je Tag. Die
 * Reihe füllt immer die ganze Breite – je näher der Tag, desto größer die Sterne. Statisch, `heute` kommt stündlich neu.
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
      className="relative isolate overflow-clip border-t-8 border-papier bg-tuerkis-hell text-tinte"
    >
      <div className="mx-auto grid max-w-(--container-inhalt) grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-8 px-4 pt-8 pb-6 md:gap-x-14 md:px-8 md:pt-abschnitt-klein md:pb-8">
        <p className="-ml-8 grid size-40 place-content-center justify-items-center bg-kobalt text-center font-display text-18 leading-tight font-bold text-weiss sternform md:ml-0 md:size-[max(18rem,var(--text-buehne)*1.94)] md:text-24 wand:text-30">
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
      <svg viewBox={`0 0 ${felder * 24} 24`} aria-hidden="true" className="tagesreihe mb-6 block w-full">
        {Array.from({ length: anzahl + 1 }, (_, i) => (
          <path
            key={i}
            d={STERN}
            transform={`translate(${12 + i * 24} 12)${i === anzahl ? ' scale(1.35)' : ''}`}
            className={i === anzahl ? 'fill-koralle' : 'fill-kobalt'}
          />
        ))}
      </svg>
    </section>
  );
}
