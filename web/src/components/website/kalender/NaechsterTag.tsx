import '@/app/gestaltung/kandil.css';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Kandilkranz } from './Kandil';
import { SternMarke } from './Marken';

const TAG_MS = 86_400_000;

/**
 * Der nächste besondere Tag, groß (Welle 17, ADR 0055): Die Zahl der Tage steht auf der dunklen Platte einer Messinglampe, im Kranz
 * darum brennen so viele Löcher, wie von den letzten 30 Tagen vergangen sind. Statisch, `heute` kommt stündlich neu.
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
  return (
    <section
      data-nur-heute
      aria-labelledby="kalender-naechster"
      className="kandil-lauf relative isolate overflow-clip border-t-8 border-papier bg-gruen-950 text-weiss"
    >
      <div className="mx-auto grid max-w-(--container-inhalt) items-center gap-x-16 px-4 pb-abschnitt-klein max-md:grid-cols-[minmax(0,1fr)] max-md:justify-items-center max-md:text-center md:grid-cols-[auto_minmax(0,1fr)] md:px-8 md:pb-10">
        <Kandilkranz tage={anzahl}>
          <p className="font-display text-18 leading-tight font-bold text-weiss lg:text-24">
            {anzahl > 0
              ? t.rich('naechster.noch', {
                  anzahl,
                  z: (zahl) => (
                    <span className="relative top-1 block text-[4.25rem] leading-[0.95] text-gold tabular-nums lg:text-[5.5rem]">
                      {zahl}
                    </span>
                  ),
                })
              : t('naechster.heute')}
          </p>
        </Kandilkranz>
        <div className="relative z-1 flex min-w-0 flex-col gap-2 max-md:items-center md:gap-4">
          <p className="text-18 font-bold text-gold md:text-20">{t('naechster.kennung')}</p>
          <h2 id="kalender-naechster" className="text-display-1 leading-[1.1] font-bold text-balance wrap-break-word">
            {titel}
          </h2>
          <p className="max-w-text text-18 leading-snug text-pretty md:text-24 md:leading-snug">{angaben}</p>
          {vorlaeufig ? (
            <p className="sr-only">{t('vorlaeufig')}</p>
          ) : (
            <p className="flex items-center gap-2 text-18 font-bold">
              <SternMarke vorlaeufig={false} className="size-6 text-gold" />
              {t('bestaetigt')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
