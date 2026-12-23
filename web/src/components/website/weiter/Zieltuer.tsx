import { cn } from '@/lib/utils';
import { Ding, DINGNAMEN, type DingName } from '../ornament/Dinge';
import { Gitter } from '../ornament/Gitter';
import * as Gegenstaende from './Gegenstaende';
import type { Tuerziel } from './ziele';

const ausSchatz = (name: string): name is DingName => (DINGNAMEN as string[]).includes(name);

/** Türblatt: Rahmen, drei Felder mit eingelegtem Muster, Klopfer; Farben aus `data-tuer` */
function Blatt({ seite }: { seite: 'links' | 'rechts' }) {
  return (
    <span data-seite={seite} className="ziel-blatt">
      <span className="ziel-feld">
        <Gitter art="acht" groesse={56} winkel={67.5} strich={2} className="size-full" />
      </span>
      <span className="ziel-feld" data-mitte="">
        <span className="ziel-stern sternform" />
      </span>
      <span className="ziel-feld">
        <Gitter art="acht" groesse={56} winkel={67.5} strich={2} className="size-full" />
      </span>
      <span className="ziel-ring" />
    </span>
  );
}

/**
 * Tür von „Weiter mit“ (ADR 0055, Welle 13): ein Steinbogen in der Fliesenwand, dahinter ein erleuchteter Raum mit dem
 * Gegenstand der nächsten Seite. Beim Heranrollen geht sie auf, unter dem Zeiger ganz (`gabe.css`). Der Seitenwechsel nimmt Lage
 * und Größe von `data-tuer` (`SeitenUebergang`). Reines Bild – wohin es geht, sagt der Verweis daneben.
 */
export function Zieltuer({ ziel }: { ziel: Tuerziel }) {
  const form = ziel.form ?? 'tor-kiel';
  const { ding } = ziel;
  return (
    <div data-tuer={ziel.tuer} data-raum={ziel.raum} data-taglicht="" className="ziel-tor">
      <span className="ziel-stufe" />
      <span className={cn('ziel-stein', form)} />
      <div className={cn('ziel-oeffnung', form)}>
        <span className="ziel-schein" />
        {ausSchatz(ding) ? (
          <Ding name={ding} className="ziel-ding" />
        ) : (
          <svg viewBox="0 0 200 200" aria-hidden="true" className="ziel-ding">
            {Gegenstaende[ding]}
          </svg>
        )}
        <Blatt seite="links" />
        <Blatt seite="rechts" />
      </div>
    </div>
  );
}
