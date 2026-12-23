import type { ReactNode } from 'react';
import { textMitSprache } from '@/components/website/Text';
import type { Sprache } from '@/lib/i18n/inhalt';
import type { UeberUnsInhalt } from '@/lib/validierung/seiteninhalte/ueber-uns';
import { Bild } from '../Bild';
import { Bildflaeche, ohneFotoVermerk } from './Bildflaeche';

/**
 * Ziel des „Wegs der Gemeinde“: Das Bild der letzten Station wird zur Wand über die ganze Breite (die Fliesen der
 * Stationen davor sind bis hierher gewachsen). Darin steht links ein Papierfeld mit dem Text, der auf den Weg folgt.
 * Die Fliese hängt am deutschen Text und ist damit in jeder Sprache dieselbe. Mit Foto trägt das Foto die Wand, sonst eine goldene Fliese; Telefon: erst das Bild, dann das Feld.
 */
export function Zielwand({
  station,
  sprache,
  children,
}: {
  station?: UeberUnsInhalt['zeitleiste'][number];
  sprache: Sprache;
  children?: ReactNode;
}) {
  return (
    <div className="goldbuehne relative isolate overflow-clip border-b-8 border-papier">
      <div className="relative -z-10 h-80 md:h-112 lg:absolute lg:inset-0 lg:h-full">
        {station?.bild ? (
          <Bild
            src={station.bild}
            alt={ohneFotoVermerk(textMitSprache(station.bildbeschreibung, sprache).text)}
            fill
            sizes="100vw"
            className="object-cover"
          />
        ) : (
          <Bildflaeche
            beschriftung={station?.bildbeschreibung.de ?? 'gebet-gemeinschaft-einheit'}
            ton="koralle"
            className="absolute inset-0 size-full"
          />
        )}
      </div>
      {children ? (
        <div className="mx-auto max-w-(--container-inhalt) lg:px-8 lg:pt-40">
          <div className="relative -mt-8 rounded-t-lg bg-papier px-4 pt-10 pb-4 md:mx-8 md:-mt-20 md:p-14 lg:mx-0 lg:mt-0 lg:w-1/2">
            {children}
          </div>
        </div>
      ) : (
        <div className="max-lg:hidden lg:h-112" />
      )}
    </div>
  );
}
