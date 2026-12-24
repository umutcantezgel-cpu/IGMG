import type { ReactNode } from 'react';
import { Gitter } from '@/components/website/ornament/Gitter';
import { cn } from '@/lib/utils';
import { Fliesensockel } from './Hausbuehne';
import type { Anstehendes } from './tagesfolge';
import { TagesZeilen } from './TagesZeile';

/** Nächstes Gebet, fertig formatiert; null = Zeiten gerade nicht verfügbar */
export type Gebetszeile = { name: string; uhrzeit: string; um: string; morgen: string | null } | null;

/**
 * Startbühne eines Kindes (ADR 0055, B-24): Der Lernweg steht vorn. Auf Tannengrün leuchtet in der Stationenwand die Tür der
 * laufenden Station; daneben ein kleines Fenster mit der nächsten Gebetszeit und, was als Nächstes ansteht. Unten läuft der
 * Fliesensockel wie auf der Hausbühne der Erwachsenen.
 */
export function Kinderbuehne({
  kennung,
  datum,
  titel,
  gebetTitel,
  gebet,
  gebetKeine,
  gebetAlle,
  gebetHref,
  lernweg,
  anstehendTitel,
  anstehend,
  leer,
  kennungKonto,
  fliese,
  band,
}: {
  kennung: string;
  datum: string;
  titel: string;
  gebetTitel: string;
  gebet: Gebetszeile;
  gebetKeine: string;
  gebetAlle: string;
  gebetHref: string;
  /** Abschnitt „Mein Lernweg“ mit der Stationenwand */
  lernweg: ReactNode;
  anstehendTitel: string;
  anstehend: Anstehendes;
  leer: string;
  kennungKonto: string;
  fliese: { titel: string; text: string };
  /** Stoffband „So geht das“: am Telefon unter dem kleinen Fenster, sonst an der Kopfzeile */
  band?: ReactNode;
}) {
  return (
    <div className="relative">
      <div className="relative isolate overflow-clip bg-gruen-950 text-weiss outline-weiss">
        <Gitter
          art="acht"
          groesse={150}
          winkel={67.5}
          strich={1.5}
          className="absolute inset-0 -z-10 size-full platte-auslauf text-gruen-700 opacity-40"
        />
        <div className="hb-weiche mx-auto grid max-w-(--container-inhalt) grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-6 px-4 pt-5 pb-6 md:px-8 md:py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[minmax(0,1fr)_auto] xl:gap-x-20">
          <div className="relative flex items-end justify-between gap-4 lg:flex-col lg:items-start lg:gap-10 gross:flex-col gross:items-start">
            <div className="min-w-0">
              <p className={cn('text-16 leading-snug font-bold text-minze md:text-18', band && 'lg:pe-36')}>
                <span className="sr-only">{kennung}, </span>
                {datum}
              </p>
              <h1 className="mt-1 text-30 leading-ueberschrift font-bold text-balance hyphens-auto max-[21rem]:text-24 md:mt-2 md:text-display-1">
                {titel}
              </h1>
            </div>
            <section aria-labelledby="gebet-titel" className="kleinfenster bogenform">
              <h2 id="gebet-titel" className="sr-only">
                {gebetTitel}
              </h2>
              <a href={gebetHref} className="kleinfenster-blick bogenform">
                {gebet ? (
                  <>
                    <span className="sr-only">
                      {gebet.name} {gebet.um}
                      {gebet.morgen ? `, ${gebet.morgen}` : ''}.
                    </span>
                    <span aria-hidden className="zeit text-20 leading-none md:text-30">
                      {gebet.uhrzeit}
                    </span>
                    <span aria-hidden className="font-display text-16 leading-tight font-bold md:text-20">
                      {gebet.name}
                    </span>
                  </>
                ) : (
                  <span className="sr-only">{gebetKeine}</span>
                )}
                <span className="sr-only">{gebetAlle}</span>
              </a>
            </section>
            {band}
          </div>
          <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">{lernweg}</div>
          <section aria-labelledby="ansteht-titel" className="min-w-0">
            <h2 id="ansteht-titel" className="font-text text-18 font-bold text-minze">
              {anstehendTitel}
            </h2>
            <TagesZeilen anstehend={anstehend} buehne="kind" leer={leer} />
          </section>
        </div>
      </div>
      <Fliesensockel kennung={kennungKonto} titel={fliese.titel} text={fliese.text} />
    </div>
  );
}
