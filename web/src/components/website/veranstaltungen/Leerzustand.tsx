import type { ReactNode } from 'react';
import { LeereWand } from '@/components/website/LeereWand';

/** Leerzustand (Muster der Startseite, REFERENZ §2): ungebrannte Fliesenwand, Überschrift, ein Satz, optional ein nächster Schritt. */
export function Leerzustand({ titel, text, aktion }: { titel: string; text: string; aktion?: ReactNode }) {
  return (
    <LeereWand>
      <h2 className="text-display-2 font-bold text-balance">{titel}</h2>
      <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{text}</p>
      {aktion}
    </LeereWand>
  );
}
