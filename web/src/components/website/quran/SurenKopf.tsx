import type { CSSProperties, ReactNode } from 'react';
import type { SureKurz } from '@/server/queries/quran';
import { SternNummer } from './Sternwand';
import { SurenSkylineKlein } from './SurenSkyline';

/**
 * Kopf der Koran-Leseseiten (Sure, Cüz): eine ruhige Platte in Kobalt über die ganze Breite – Nummer im goldenen Stern
 * (Morph-Ziel aus dem Register), Umschrift als h1, rechts der arabische Name aus der Datenbank, darunter die kleine
 * Suren-Skyline mit dem eigenen Pfeiler in Gold: So steht die Sure an ihrem Platz im Koran. Bewusst niedrig, der erste
 * Vers steht auch auf dem Telefon im ersten Bild.
 */
export function SurenKopf({
  kennung,
  nr,
  nameAr,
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
  titel: string;
  angaben?: ReactNode;
  suren: SureKurz[];
  /** Hervorgehobene Suren der Skyline */
  von: number;
  bis?: number;
  sternStil?: CSSProperties;
  titelStil?: CSSProperties;
}) {
  return (
    <section className="bg-kobalt text-weiss">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-4 px-4 pt-5 md:gap-6 md:px-8 md:pt-9">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 md:gap-x-7">
          <SternNummer nr={nr} stil={sternStil} className="row-span-2 bg-gold text-tinte max-md:size-16 max-md:text-24" />
          <h1 id="sure-titel" style={titelStil} className="self-end text-display-2 text-balance break-words md:text-display-1">
            {titel}
          </h1>
          {nameAr ? (
            <p
              lang="ar"
              dir="rtl"
              className="font-kufi text-24 leading-tight font-semibold md:row-span-2 md:text-display-1 md:leading-tight"
            >
              {nameAr}
            </p>
          ) : null}
          <p className="flex flex-wrap items-center gap-x-2 self-start text-18 max-md:col-span-2 md:col-start-2 md:text-20">
            <span className="font-bold">{kennung}</span>
            {angaben}
          </p>
        </div>
        <SurenSkylineKlein suren={suren} von={von} bis={bis} className="h-6 w-full text-tuerkis-hell md:h-12" />
      </div>
    </section>
  );
}
