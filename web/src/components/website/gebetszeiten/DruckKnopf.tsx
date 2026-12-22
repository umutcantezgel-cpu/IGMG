'use client';

import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/**
 * Druckknopf der Monatsansicht (window.print). Symbol und Text kommen als Kinder vom Server (K-12), damit das
 * lucide-Symbol nicht im Browser-Code liegt (H-L01, JS ≤ 180 kB gz). `website` für die öffentlichen Seiten (Tinte).
 */
export function DruckKnopf({ website = false, children }: { website?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={klassen(
        'inline-flex min-h-12 druck cursor-pointer items-center gap-2 border-2 px-5 font-bold transition duration-(--dauer-rueckmeldung) print:hidden',
        website
          ? 'rounded-pill border-tinte text-tinte hover:bg-tinte hover:text-weiss'
          : 'rounded-md border-gruen-700 bg-weiss text-gruen-800 hover:bg-gruen-50',
      )}
    >
      {children}
    </button>
  );
}
