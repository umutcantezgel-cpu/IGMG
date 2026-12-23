import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/** Eine Gruppe von Bedienelementen unter einem Strich; mit `fuer` gehört der Titel zu einem einzelnen Feld */
export function Gruppe({
  titel,
  fuer,
  linie = 'border-tinte',
  children,
}: {
  titel: string;
  fuer?: string;
  /** Farbe des Strichs, auf farbigem Grund z. B. `border-weiss/40` */
  linie?: string;
  children: ReactNode;
}) {
  const klasse = 'mb-3 block pt-3 text-24 leading-tight font-bold';
  return fuer ? (
    <div className={klassen('border-t-2', linie)}>
      <label htmlFor={fuer} className={klassen(klasse, 'font-display')}>
        {titel}
      </label>
      {children}
    </div>
  ) : (
    <fieldset className={klassen('border-t-2', linie)}>
      <legend className={klassen(klasse, 'float-left w-full font-display')}>{titel}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}
