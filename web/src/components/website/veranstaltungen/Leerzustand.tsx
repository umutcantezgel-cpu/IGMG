import type { ReactNode } from 'react';
import { Zustandsgrafik } from '@/components/website/Zustandsgrafik';

/** Leerzustand (Muster der Startseite, REFERENZ §2): Zustandsgrafik, Überschrift, ein Satz, optional ein nächster Schritt. */
export function Leerzustand({ titel, text, aktion }: { titel: string; text: string; aktion?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-5 border-y-2 border-tinte py-12 md:py-16">
      <Zustandsgrafik art="leer" />
      <h2 className="text-display-2 font-bold text-balance">{titel}</h2>
      <p className="max-w-text text-20 leading-einleitung text-pretty text-tinte-2">{text}</p>
      {aktion}
    </div>
  );
}
