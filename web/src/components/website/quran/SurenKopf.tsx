import type { CSSProperties, ReactNode } from 'react';
import type { SureKurz } from '@/server/queries/quran';
import { SternNummer } from './Sternwand';
import { SurenSkylineKlein } from './SurenSkyline';

/** Breite der 114 Surennamen in der Kufi-Schrift, in Zehnteln der Schriftgröße (gemessen; die Buchstabenzahl sagt darüber zu wenig) */
// prettier-ignore
const BREITEN = [31, 28, 39, 28, 35, 31, 36, 28, 27, 26, 22, 32, 26, 34, 23, 24, 31, 39, 24, 19, 29, 19, 44, 22, 34, 36, 24, 40, 52, 26, 27, 37, 37, 17, 28, 16, 44, 15, 25, 22, 35, 35, 37, 32, 29, 39, 29, 25, 38, 8, 41, 31, 25, 26, 33, 36, 31, 42, 26, 42, 31, 32, 47, 31, 35, 34, 31, 25, 28, 36, 18, 18, 32, 31, 34, 32, 48, 19, 40, 22, 39, 40, 50, 40, 30, 35, 27, 37, 26, 23, 35, 20, 34, 29, 21, 25, 26, 25, 31, 43, 34, 36, 31, 33, 23, 27, 36, 35, 47, 29, 32, 39, 25, 26];
/** Schriftgröße des arabischen Namens in der Randspalte: kurze Namen riesig, lange füllen genau die Breite. */
const plakat = (nr: number) => `min(10rem, ${(970 / (BREITEN[nr - 1] ?? 50)).toFixed(1)}cqi)`;

/**
 * Kopf der Koran-Leseseiten (Sure, Cüz) auf dem Einband in Grün: Nummer im goldenen Stern (Morph-Ziel aus dem Register),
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
  nameStil,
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
  nameStil?: CSSProperties;
}) {
  const lang = titel.length > 11;
  return (
    <section className="mushaf-deckel text-weiss">
      <div className="mx-auto flex max-w-(--container-inhalt) flex-col gap-3 px-4 pt-4 md:gap-6 md:px-8 md:pt-9 xl:gap-8 xl:px-0 xl:pt-0">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 md:gap-x-7 xl:@container xl:grid-cols-1 xl:gap-y-3 gross:grid-cols-[auto_minmax(0,1fr)]">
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
              style={{ '--plakat': plakat(nr), ...nameStil } as CSSProperties}
              className="mushaf-name font-kufi text-24 leading-tight font-semibold md:row-span-2 md:text-display-1 md:leading-tight gross:col-start-2 gross:justify-self-start gross:text-30"
            >
              {nameAr}
            </p>
          ) : null}
          <p className="flex flex-wrap items-center gap-x-2 self-start text-16 max-md:col-span-2 md:text-20 max-xl:md:col-start-2 xl:row-start-3 xl:text-18 gross:col-span-full">
            <span className="font-bold">{kennung}</span>
            {angaben}
          </p>
          {bild ? <div className="max-xl:hidden xl:row-start-4 xl:pt-6">{bild}</div> : null}
        </div>
        <SurenSkylineKlein suren={suren} von={von} bis={bis} className="h-6 w-full text-minze md:h-12" />
      </div>
    </section>
  );
}
