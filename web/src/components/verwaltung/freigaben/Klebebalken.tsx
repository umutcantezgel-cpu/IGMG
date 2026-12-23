'use client';

import { type ReactNode, useRef } from 'react';
import { useLeistenAbstand } from '@/components/verwaltung/speicherleiste';

/**
 * Balken am unteren Rand langer Blätter (Muster `SpeicherBalken`): bleibt im Blick, verdeckt nie den Fokus
 * (`useLeistenAbstand`) und gibt am Ende des Blatts seinen Platz frei.
 */
export function Klebebalken({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLeistenAbstand(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
