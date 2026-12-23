'use client';

import { useRef, type ReactNode } from 'react';
import { useLeistenAbstand } from './speicherleiste';

/** Speicherleiste der langen Editoren: bleibt unten im Blick, der Fokus wird nie von ihr verdeckt (`useLeistenAbstand`). */
export function SpeicherBalken({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLeistenAbstand(ref);
  return (
    <div
      ref={ref}
      className="sticky bottom-0 z-(--ebene-kopf) -mx-4 flex flex-wrap items-center gap-3 border-t-2 border-tinte bg-papier px-4 py-3 md:mx-0 md:px-0 max-md:[&>button[type=submit]]:grow"
    >
      {children}
    </div>
  );
}
