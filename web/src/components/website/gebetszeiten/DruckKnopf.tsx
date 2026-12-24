'use client';

import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/**
 * Druckknopf der Monatsansicht (window.print). Symbol und Text kommen als Kinder vom Server (K-12), damit das
 * lucide-Symbol nicht im Browser-Code liegt (H-L01, JS ≤ 180 kB gz). `voll`: gefüllt, wo Drucken die Hauptsache ist.
 */
export function DruckKnopf({ children, voll = false }: { children: ReactNode; voll?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={klassen(
        'inline-flex druck cursor-pointer items-center rounded-pill font-bold transition duration-(--dauer-rueckmeldung) print:hidden',
        voll
          ? 'min-h-14 gap-3 bg-gruen-950 px-7 text-20 text-weiss hover:bg-gruen-800'
          : 'min-h-12 gap-2 border-2 border-tinte px-5 text-tinte hover:bg-gruen-950 hover:text-weiss',
      )}
    >
      {children}
    </button>
  );
}
