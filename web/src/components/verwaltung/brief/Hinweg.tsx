'use client';

import { useLinkStatus } from 'next/link';
import type { ReactNode } from 'react';

/**
 * Inhalt eines Filterlinks: Solange die Antwort des Servers unterwegs ist, trägt er `data-hin` – der Tipp ist sofort zu sehen.
 * Gewählt (`aria-current`) ist der Reiter erst mit seiner Liste.
 */
export function Hinweg({ className, children }: { className?: string; children: ReactNode }) {
  const { pending } = useLinkStatus();
  return (
    <span data-hin={pending || undefined} className={className}>
      {children}
    </span>
  );
}
