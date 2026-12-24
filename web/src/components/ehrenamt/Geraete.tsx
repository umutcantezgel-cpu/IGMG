import '@/app/gestaltung/dienstwand.css';
import type { CSSProperties, ReactNode } from 'react';
import type { DienstSymbol } from '@/lib/ehrenamt/symbole';
import { klassen } from '@/lib/klassen';

/** Bis hierher hat jeder Platz sein eigenes Gerät; darüber zeigt ein großes Gerät den Anteil */
export const PLAETZE_EINZELN = 6;

/**
 * Ein Gerät der Dienstwand. `voll`: jemand kommt, die Farbe steht darin. `stand` (0 bis 1): nur bis zu diesem Anteil gefüllt.
 * Rein dekorativ, der Stand steht immer auch als Satz daneben. Braucht den `Geraetevorrat` auf derselben Seite; ohne Hooks und ohne
 * Zeichnungen, deshalb auch in Client-Komponenten.
 */
export function Geraet({
  symbol,
  voll = false,
  stand,
  className,
}: {
  symbol: DienstSymbol;
  voll?: boolean;
  stand?: number;
  className?: string;
}) {
  const ganz = voll || (stand ?? 0) >= 1;
  return (
    <span
      aria-hidden
      className={klassen('dienst-geraet', className)}
      data-voll={ganz || undefined}
      style={stand === undefined ? undefined : ({ '--stand': `${Math.round(stand * 100)}%` } as CSSProperties)}
    >
      <svg viewBox="0 0 200 200">
        <use href={`#dienst-${symbol}-umriss`} />
      </svg>
      <svg viewBox="0 0 200 200" className="dienst-farbe">
        <use href={`#dienst-${symbol}`} />
      </svg>
    </span>
  );
}

/**
 * Alle Plätze eines Dienstes an der Leiste: zuerst die anderen, dann der eigene (`eigener`, z. B. Stern und „Sie“ unter dem Gerät),
 * dann die leeren. `vergeben` zählt die anderen, ohne den eigenen.
 */
export function Geraetereihe({
  symbol,
  plaetze,
  vergeben,
  eigener,
  className,
}: {
  symbol: DienstSymbol;
  plaetze: number;
  vergeben: number;
  eigener?: ReactNode;
  className?: string;
}) {
  const belegt = Math.min(plaetze, vergeben + (eigener ? 1 : 0));
  if (plaetze > PLAETZE_EINZELN)
    return (
      <div className={klassen('dienst-reihe', className)}>
        <span className="dienst-platz" data-gross>
          <Geraet symbol={symbol} stand={belegt / plaetze} />
          {eigener}
        </span>
      </div>
    );
  return (
    <div className={klassen('dienst-reihe', className)}>
      {Array.from({ length: plaetze }, (_, i) => (
        <span key={i} className="dienst-platz">
          <Geraet symbol={symbol} voll={i < belegt} />
          {eigener && i === belegt - 1 ? eigener : null}
        </span>
      ))}
    </div>
  );
}
