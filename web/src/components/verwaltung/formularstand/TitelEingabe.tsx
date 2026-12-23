'use client';

import type { ComponentProps } from 'react';
import { titelEingabe } from '@/components/verwaltung/Feld';
import { cn } from '@/lib/utils';

/**
 * Titelfeld des Schreibblatts: so groß wie später die Überschrift, wächst mit dem Text und bricht um, statt am Telefon abzuschneiden.
 * Ein Titel bleibt trotzdem eine Zeile Text: Zeilenumbrüche (Eingabetaste, Einfügen) werden zu Leerzeichen.
 */
export function TitelEingabe({ className, ...rest }: Omit<ComponentProps<'textarea'>, 'rows'>) {
  return (
    <textarea
      {...rest}
      rows={1}
      className={cn(titelEingabe, 'field-sizing-content contain-inline-size resize-none leading-tight', className)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.preventDefault();
      }}
      onInput={(e) => {
        const feld = e.currentTarget;
        if (feld.value.includes('\n')) feld.value = feld.value.replace(/\s*\n\s*/g, ' ');
      }}
    />
  );
}
