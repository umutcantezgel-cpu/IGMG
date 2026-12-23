import type { CSSProperties, ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/**
 * Sternwand (Musterkatalog Nr. 10): Zählbares als Wand aus Achtsternen, Spitze an Spitze wie in Kubadabad – fünf Sterne je
 * Reihe am Telefon (≥ 70 px), zehn ab md. Die Kreuze dazwischen sind die Grundfläche und nie ein eigenes Motiv.
 */
export function Sternwand({ children, className }: { children: ReactNode; className?: string }) {
  return <ol className={klassen('grid grid-cols-5 md:grid-cols-10', className)}>{children}</ol>;
}

/** Ziffer im Stern: groß, dazu der innere Fokusring (die Sternform schneidet einen Ring außen ab). */
export function SternZiffer({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={klassen('grid size-3/5 place-items-center rounded-pill zeit text-24 leading-none md:text-36 lg:text-48', className)}>
      {children}
    </span>
  );
}

/** Fläche eines Sterns als Link: Glasur wechselt auf Gold, im Fokus zusätzlich mit innerem Ring. */
export const STERN_LINK =
  'group grid aspect-square sternform place-items-center no-underline outline-none transition-colors duration-(--dauer-rueckmeldung)';

/** Einzelner Achtstern mit Nummer, als Fläche in einer Glasur (Farben über `className`). */
export function SternNummer({ nr, stil, className }: { nr: ReactNode; stil?: CSSProperties; className?: string }) {
  return (
    <span
      aria-hidden
      style={stil}
      className={klassen('grid size-28 shrink-0 place-items-center zeit text-48 leading-none sternform', className)}
    >
      {nr}
    </span>
  );
}
