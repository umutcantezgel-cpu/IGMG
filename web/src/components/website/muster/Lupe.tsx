'use client';

import '@/app/gestaltung/werkstatt.css';
import type { PointerEvent, ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/**
 * Lupe unter die Glasur (Vorbild: Topkapı-Rolle, deren Hilfslinien nur eingeritzt sind): `children` ist die farbige Fliese,
 * `unten` die Zeichnung in denselben Maßen. Unter Maus oder Finger öffnet sich ein Kreis; ohne Zeiger wandert beim Rollen
 * ein Lichtstreifen, reduziert stehen beide Hälften nebeneinander (werkstatt.css). Dekorativ, erklärt wird im Text daneben.
 */
export function Lupe({ unten, children, className }: { unten: ReactNode; children: ReactNode; className?: string }) {
  function zeige(e: PointerEvent<HTMLDivElement>) {
    const feld = e.currentTarget;
    const { left, top } = feld.getBoundingClientRect();
    feld.style.setProperty('--lupe-x', `${e.clientX - left}px`);
    feld.style.setProperty('--lupe-y', `${e.clientY - top}px`);
    feld.dataset.zeigt = '';
  }
  return (
    <div
      aria-hidden="true"
      className={klassen('lupe', className)}
      onPointerDown={zeige}
      onPointerMove={zeige}
      onPointerLeave={(e) => delete e.currentTarget.dataset.zeigt}
    >
      {children}
      <span className="lupe-rand" />
      <div className="lupe-unten">{unten}</div>
    </div>
  );
}
