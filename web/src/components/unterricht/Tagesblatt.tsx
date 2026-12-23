import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';

/**
 * Tagesblatt der Lehrkraft (ADR 0055) nach dem türkischen Abreißkalender (Takvim): An der dunklen Wand hängt der Block mit
 * dem heutigen Blatt – Tag als große Ziffer, daneben der Unterricht von heute oder, wenn keiner ansteht, der nächste.
 */
export function Tagesblatt({
  kennung,
  titel,
  untertitel,
  heuteTitel,
  datum,
  tag,
  wochentag,
  monat,
  hijri,
  children,
}: {
  kennung: string;
  titel: string;
  untertitel: string;
  heuteTitel: string;
  /** Kalendertag „JJJJ-MM-TT“ */
  datum: string;
  tag: number;
  wochentag: string;
  monat: string;
  hijri: string;
  children: ReactNode;
}) {
  return (
    <div className="relative isolate overflow-clip bg-gruen-950 text-weiss">
      <Gitter
        art="acht"
        groesse={170}
        winkel={67.5}
        strich={1.6}
        className="absolute inset-0 -z-10 size-full mask-l-from-40% mask-l-to-90% text-gold opacity-40"
      />
      <div className="mx-auto grid max-w-(--container-inhalt) gap-x-14 gap-y-8 px-4 pt-8 pb-12 md:px-8 md:pt-12 md:pb-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center">
        <div>
          <p className="text-18 font-bold text-gruen-100">{kennung}</p>
          <h1 className="mt-2 text-display-1 font-bold text-balance">{titel}</h1>
          <p className="mt-4 text-20 leading-einleitung text-pretty text-gruen-100">{untertitel}</p>
        </div>
        <section id="heute" aria-labelledby="heute-titel" className="tagesblatt scroll-mt-6 text-tinte">
          <span aria-hidden className="tagesblatt-schiene" />
          <div className="flex items-baseline justify-between gap-4 bg-koralle px-5 pt-7 pb-3 font-display text-20 font-bold text-weiss md:px-8 md:text-24">
            <h2 id="heute-titel" className="font-display text-24 font-bold md:text-30">
              {heuteTitel}
            </h2>
            <span>{monat}</span>
          </div>
          <div className="grid md:grid-cols-[auto_minmax(0,1fr)]">
            <time
              dateTime={datum}
              className="flex items-end gap-4 px-5 pt-6 pb-4 md:flex-col md:items-center md:justify-center md:gap-0 md:border-r-2 md:border-tinte md:px-10 md:py-8"
            >
              <span className="zeit text-anzeige-96 leading-[0.8] text-koralle md:text-anzeige-144">{tag}</span>
              <span className="flex flex-col md:mt-5 md:items-center">
                <span className="font-display text-24 leading-tight font-bold md:text-30">{wochentag}</span>
                <span className="text-16 text-tinte-2 md:text-18">{hijri}</span>
              </span>
            </time>
            <div className="flex min-w-0 flex-col justify-center px-5 pb-6 max-md:border-t-2 max-md:border-tinte md:px-8 md:py-6">
              {children}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
