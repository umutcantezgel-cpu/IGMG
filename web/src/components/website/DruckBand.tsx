import type { ReactNode } from 'react';
import { Fliese, type FliesenTon } from './ornament/Fliese';

/**
 * Kopf eines gedruckten Blattes (ADR 0055): eine Fliesenwand über die ganze Breite, aus der Kennung gerechnet – jeder Monat
 * hat seine eigene –, davor ein helles Schild mit Titel und Jahr. Nur im Druck sichtbar; der Abschnitt darum trägt
 * `druckblatt` (randloses A4, `globals.css`) und blendet seine Bildschirm-Überschrift im Druck aus. Für Vorlesehilfen
 * verborgen, weil die Überschrift des Abschnitts dasselbe sagt. `zierde` steht rechts auf dunklem Grund (Ramadan: die
 * Rosette der Fastentage zum Ausmalen).
 */
export function DruckBand({
  titel,
  jahr,
  zeile,
  ton,
  zierde,
}: {
  titel: string;
  jahr?: string | number;
  zeile: string;
  ton: FliesenTon;
  zierde?: ReactNode;
}) {
  return (
    <div aria-hidden data-druckbild="band" className="relative hidden h-[56mm] overflow-clip print:block">
      <Fliese kennung={`druck-${titel}-${jahr ?? ''}`} ton={ton} className="absolute inset-0 size-full" />
      {zierde ? <div className="absolute inset-y-0 right-0 w-[70mm] bg-gruen-950 p-[3mm] pl-[11mm]">{zierde}</div> : null}
      <div className="absolute bottom-0 left-0 min-w-[118mm] bg-weiss pt-[6mm] pr-[12mm] pl-[14mm]">
        <p className="font-display text-[14pt] leading-tight font-bold">{zeile}</p>
        <p className="font-display text-[44pt] leading-[1.05] font-extrabold whitespace-nowrap">
          {titel}
          {jahr ? <span className="text-gold-tief"> {jahr}</span> : null}
        </p>
      </div>
    </div>
  );
}
