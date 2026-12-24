'use client';

import { useEffect, useRef } from 'react';
import { fuelleFeld, nimmBrief } from '@/lib/formulare/mitgebracht';

/**
 * Zeile über dem Kontaktformular, wenn eine andere Seite einen Brief mitgegeben hat (`lib/formulare/mitgebracht`): Betreff und Text
 * stehen dann schon in den Feldern. Die Zeile bleibt verborgen, solange nichts mitkam; sie steht im Formular und weicht beim
 * Absenden der Antwort.
 */
export function Mitgebracht({ text }: { text: string }) {
  const zeile = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const p = zeile.current;
    const felder = p?.closest('form')?.elements;
    if (!p || !felder?.namedItem('nachricht')) return;
    const brief = nimmBrief();
    if (!brief) return;
    fuelleFeld(felder.namedItem('betreff'), brief.betreff);
    fuelleFeld(felder.namedItem('nachricht'), brief.text);
    // Das Element gehört dem Server und ändert sich dort nie; ein Zustand in React brächte nur ein zweites Zeichnen
    p.hidden = false;
  }, []);
  return (
    <p
      ref={zeile}
      role="status"
      hidden
      className="border-l-4 border-gold bg-lampe px-4 py-3 text-18 leading-snug text-pretty text-tinte"
      data-taglicht
    >
      {text}
    </p>
  );
}
