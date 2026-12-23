import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Gitter } from './ornament/Gitter';

/**
 * Levha (ADR 0055): eine Schrifttafel gibt einem Text ohne Bild den Rang eines Bildes. Rahmen in Glasur mit feinem Gitter,
 * gerundetes Feld mit Goldlinie – die Zwickel entstehen dadurch von selbst –, darunter der Gürtel mit Quelle und Nummer.
 * Für Hadith, Zitat, Freitagspredigt und Übersetzung. Im Feld selbst liegt nie ein Muster (Lesetext, Koran-Text).
 */
export function Tafel({
  children,
  guertel,
  glasur = 'tuerkis',
  className,
}: {
  children: ReactNode;
  /** Quelle, Nummer, Weg */
  guertel?: ReactNode;
  glasur?: 'tuerkis' | 'kobalt' | 'gruen' | 'koralle';
  className?: string;
}) {
  const flaeche = { tuerkis: 'bg-salbei', kobalt: 'bg-zypresse', gruen: 'bg-gruen-950', koralle: 'bg-koralle' }[glasur];
  return (
    <figure className={cn('relative isolate overflow-clip rounded-lg p-3 md:p-5', flaeche, className)}>
      <Gitter art="acht" groesse={56} winkel={67.5} strich={1.2} className="absolute inset-0 -z-10 size-full text-gold opacity-55" />
      <div className="rounded-[clamp(2rem,9cqi,5rem)] border-3 border-gold bg-papier px-[clamp(1.5rem,6cqi,5rem)] py-[clamp(2rem,6cqi,4.5rem)] text-tinte">
        {children}
      </div>
      {guertel ? (
        <figcaption className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 rounded-md bg-gruen-950 px-5 py-3 text-center text-18 text-weiss md:mt-5">
          {guertel}
        </figcaption>
      ) : null}
    </figure>
  );
}
