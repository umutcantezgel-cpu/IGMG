'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { fuelleFeld, nimmBrief } from '@/lib/formulare/mitgebracht';

/**
 * Zeile über dem Kontaktformular, wenn eine andere Seite einen Brief mitgegeben hat (`lib/formulare/mitgebracht`): Betreff und Text
 * stehen dann schon in den Feldern. Die Zeile bleibt verborgen, solange nichts mitkam; sie steht im Formular und weicht beim
 * Absenden der Antwort. Kam der Brief durch den Schlitz des Spendensteins, fällt die Münze (`muenze`) auf die Zeile.
 */
export function Mitgebracht({ text, muenze }: { text: string; muenze: ReactNode }) {
  const zeile = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const p = zeile.current;
    const felder = p?.closest('form')?.elements;
    if (!p || !felder?.namedItem('nachricht')) return;
    const brief = nimmBrief();
    if (!brief) return;
    fuelleFeld(felder.namedItem('betreff'), brief.betreff);
    fuelleFeld(felder.namedItem('nachricht'), brief.text);
    const siegel = p.querySelector<HTMLElement>('[data-muenze]');
    if (siegel) siegel.hidden = !brief.muenze;
    // Das Element gehört dem Server und ändert sich dort nie; ein Zustand in React brächte nur ein zweites Zeichnen
    p.hidden = false;
  }, []);
  return (
    <p
      ref={zeile}
      role="status"
      hidden
      className="flex items-center gap-4 border-l-4 border-gold bg-lampe px-4 py-3 text-18 leading-snug text-pretty text-tinte [&[hidden]]:hidden"
      data-taglicht
    >
      <span
        aria-hidden
        data-muenze=""
        hidden
        className="block w-12 shrink-0 transition-[translate,opacity] delay-(--dauer-wechsel) duration-(--dauer-auftritt) ease-(--ease-eintritt) starting:-translate-y-24 starting:opacity-0 [&[hidden]]:hidden"
      >
        {muenze}
      </span>
      <span className="min-w-0">{text}</span>
    </p>
  );
}
