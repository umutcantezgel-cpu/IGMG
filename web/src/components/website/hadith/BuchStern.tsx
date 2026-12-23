import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

const ART = {
  // Register: Stern in Kobalt, unter dem Zeiger golden (die Zeile wird dabei kobalt)
  zeile:
    'size-14 bg-kobalt text-18 text-weiss transition-colors duration-(--dauer-rueckmeldung) group-hover:bg-gold group-hover:text-tinte md:size-18 md:text-24',
  // Kopf der Buchseite: große Marke in einer Zeile mit dem Titel (Morph-Ziel des Registers, Sichtabnahme H-3)
  kopf: 'size-16 bg-licht-knopf text-20 text-licht-knopf-text md:size-28 md:text-48',
  // Nächstes Buch am Ende der Seite
  weiter: 'size-28 bg-gold text-48 text-tinte md:size-56 md:text-anzeige-96',
} as const;

/**
 * Buchnummer im Achtstern (Hadith-Register und Kopf der Buchseite), als volle Fläche. Dekorativ: Die Nummer steht für
 * Hilfsmittel im Linktext bzw. in der Kennung. `morph` markiert die Marke der Zeile für den Seitenwechsel, `stil` trägt
 * den festen Übergangsnamen auf der Buchseite (morph.ts).
 */
export function BuchStern({
  nr,
  art,
  morph,
  stil,
  className,
}: {
  nr: number;
  art: keyof typeof ART;
  morph?: string;
  stil?: CSSProperties;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-morph={morph}
      style={stil}
      className={cn('grid shrink-0 place-items-center zeit leading-none sternform', ART[art], className)}
    >
      {nr}
    </span>
  );
}
