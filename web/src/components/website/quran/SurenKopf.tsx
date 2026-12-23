import type { CSSProperties, ReactNode } from 'react';
import type { SureKurz } from '@/server/queries/quran';
import { SternNummer } from './Sternwand';
import { SurenSkylineKlein } from './SurenSkyline';

/** Schriftgröße des arabischen Namens in der Randspalte: kurze Namen riesig, lange füllen genau die Breite. */
const plakat = (name: string) => `min(10rem, ${(168 / Math.max(3, Array.from(name).length)).toFixed(1)}cqi)`;

/**
 * Kopf der Koran-Leseseiten (Sure, Cüz) auf dem Einband in Kobalt: Nummer im goldenen Stern (Morph-Ziel aus dem Register),
 * Umschrift als h1, der arabische Name aus der Datenbank und die kleine Suren-Skyline mit dem eigenen Pfeiler in Gold – so
 * steht die Sure an ihrem Platz im Koran. Bis xl ein niedriges Band über dem Buch (Vers 1 steht auch am Telefon im ersten
 * Bild), ab xl die Randspalte neben dem Buch: Sie bleibt beim Lesen stehen, der Name wird zum Plakat.
 */
export function SurenKopf({
  kennung,
  nr,
  nameAr,
  bild,
  titel,
  angaben,
  suren,
  von,
  bis = von,
  sternStil,
  titelStil,
}: {
  kennung: string;
  nr: number;
  /** Arabischer Name (nur aus der Quelle); fehlt er, steht nur die Umschrift */
  nameAr?: string | null;
  /** Bild der Randspalte ab xl statt des arabischen Namens (Cüz-Rose) */
  bild?: ReactNode;
  titel: string;
  angaben?: ReactNode;
  suren: SureKurz[];
  /** Hervorgehobene Suren der Skyline */
  von: number;
  bis?: number;
  sternStil?: CSSProperties;
  titelStil?: CSSProperties;
}) {
  const lang = titel.length > 11;
  return (
    <section className="mushaf-deckel text-weiss">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-4 px-4 pt-5 md:gap-6 md:px-8 md:pt-9 xl:gap-8 xl:px-0 xl:pt-0">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 md:gap-x-7 xl:@container xl:grid-cols-1 xl:gap-y-3">
          <SternNummer
            nr={nr}
            stil={sternStil}
            className={
              bild
                ? 'row-span-2 bg-gold text-tinte max-md:size-16 max-md:text-24 xl:hidden'
                : 'row-span-2 bg-gold text-tinte max-md:size-16 max-md:text-24 xl:row-span-1 xl:mb-3 xl:size-24 xl:text-36'
            }
          />
          <h1
            id="sure-titel"
            style={titelStil}
            className={`self-end text-display-2 break-words md:text-display-1 ${lang ? 'xl:text-36' : 'xl:text-48'} xl:leading-tight`}
          >
            {titel}
          </h1>
          {nameAr ? (
            <p
              lang="ar"
              dir="rtl"
              style={{ '--plakat': plakat(nameAr) } as CSSProperties}
              className="mushaf-name font-kufi text-24 leading-tight font-semibold md:row-span-2 md:text-display-1 md:leading-tight"
            >
              {nameAr}
            </p>
          ) : null}
          <p className="flex flex-wrap items-center gap-x-2 self-start text-18 max-md:col-span-2 md:text-20 max-xl:md:col-start-2 xl:row-start-3 xl:text-18">
            <span className="font-bold">{kennung}</span>
            {angaben}
          </p>
          {bild ? <div className="max-xl:hidden xl:row-start-4 xl:pt-6">{bild}</div> : null}
        </div>
        <SurenSkylineKlein suren={suren} von={von} bis={bis} className="h-6 w-full text-tuerkis-hell md:h-12" />
      </div>
    </section>
  );
}
