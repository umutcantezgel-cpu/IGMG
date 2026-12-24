import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Gitter } from '../ornament/Gitter';
import { Gegenstand } from './Gegenstand';
import type { Tuerziel } from './ziele';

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
 * Gegenstand der nächsten Seite, oder was dort heute steht (`bild`, `weiter/Heute`). Beim Heranrollen geht sie auf, unter dem Zeiger ganz (`gabe.css`). Der Seitenwechsel nimmt Lage
 * und Größe von `data-tuer` (`SeitenUebergang`). Reines Bild – wohin es geht, sagt der Verweis daneben.
 */
export function Zieltuer({ ziel, bild }: { ziel: Tuerziel; bild?: ReactNode }) {
  const form = ziel.form ?? 'tor-kiel';
  return (
    <div data-tuer={ziel.tuer} data-raum={ziel.raum} data-taglicht="" className="ziel-tor">
      <span className="ziel-stufe" />
      <span className={cn('ziel-stein', form)} />
      <div className={cn('ziel-oeffnung', form)}>
        <span className="ziel-schein" />
        {bild ? (
          <svg viewBox="0 0 200 200" aria-hidden="true" className="ziel-ding">
            {bild}
          </svg>
        ) : (
          <Gegenstand name={ziel.ding} className="ziel-ding" />
        )}
        <Blatt seite="links" />
        <Blatt seite="rechts" />
      </div>
    </div>
  );
}
