import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { mitStrich } from '@/components/website/umbruch';

/**
 * Kopf der Detailseiten (Beitrag, Termin, Projekt; ADR 0055): Die Fliese oder das Foto aus der Liste steht randlos über zwei Dritteln
 * der Breite, der Titel liegt auf einem Papierfeld, das nur ihren unteren Rand überdeckt – so bleibt der Hauptstern (Mitte
 * des Bildes) frei. Am Telefon steht das Bild oben, das Feld schiebt sich darüber. Links oben bleibt ein Feld Himmel für den
 * Rückweg; ohne Rückweg geht das Bild über die ganze Breite.
 */
export function DetailKopf({
  oben,
  kennung,
  titel,
  titelId,
  titelLang,
  titelStil,
  titelZeichen,
  bild,
  kinder,
}: {
  /** Rückweg zur Liste */
  oben?: ReactNode;
  kennung?: ReactNode;
  titel: string;
  titelId?: string;
  titelLang?: string;
  /** Übergangsname des Titels (Morph aus der Liste) */
  titelStil?: CSSProperties;
  /** Zeichen in derselben Zeile vor dem Titel (dekorativ) */
  titelZeichen?: ReactNode;
  /** Füllt die Fläche (`size-full`) */
  bild: ReactNode;
  kinder?: ReactNode;
}) {
  const h1 = (
    <h1
      id={titelId}
      lang={titelLang}
      style={titelStil}
      className={cn('min-w-0 text-display-1 font-bold text-balance wrap-break-word', titelZeichen ? 'max-md:text-36' : null)}
    >
      {mitStrich(titel)}
    </h1>
  );
  return (
    <section
      className={cn(
        'relative isolate overflow-clip',
        oben ? 'lg:[--bild:--spacing(100)] lg:[--deckt:--spacing(26)]' : 'lg:[--bild:--spacing(104)] lg:[--deckt:--spacing(20)]',
      )}
    >
      {/* Unter 64rem führt schon die Kopfzeile zurück zur Liste: Der Rückweg steht nur am Großbild */}
      {oben ? (
        <div className="absolute inset-x-0 top-0 -z-10 h-(--bild) bg-linear-to-b from-licht-1 to-licht-2 py-6 text-licht-text max-lg:hidden">
          <div className="mx-auto flex max-w-(--container-inhalt) px-8">{oben}</div>
        </div>
      ) : null}
      <div
        className={cn(
          'relative overflow-clip lg:absolute lg:top-0 lg:right-0 lg:-z-10 lg:h-(--bild)',
          oben ? 'h-64 md:h-96 lg:w-2/3' : 'h-72 md:h-112 lg:w-full',
        )}
      >
        {bild}
      </div>
      <div className="relative mx-auto max-w-(--container-inhalt) lg:pointer-events-none lg:px-8 lg:pt-[calc(var(--bild)-var(--deckt))]">
        <div className="detail-karte relative -mt-14 mr-6 flex min-h-14 flex-col gap-4 bg-papier px-4 pt-7 pb-2 text-tinte before:absolute before:inset-y-0 before:right-full before:w-screen before:bg-papier md:-mt-20 md:mr-24 md:gap-5 md:px-8 md:pt-10 lg:pointer-events-auto lg:mt-0 lg:mr-0 lg:w-3/4 lg:pt-12 lg:pr-16 lg:pl-0">
          {kennung}
          {titelZeichen ? (
            <div className="flex min-w-0 items-start gap-4 md:gap-6">
              {titelZeichen}
              {h1}
            </div>
          ) : (
            h1
          )}
          {kinder}
        </div>
      </div>
    </section>
  );
}
