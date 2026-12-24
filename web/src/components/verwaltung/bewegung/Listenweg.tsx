'use client';

import { type ReactNode, useRef } from 'react';
import { Wandern } from './Wandern';

/**
 * Listen der Verwaltung, deren Einträge vom Server kommen (Filter, Papierkorb, Freigabe): Was bleibt, rückt an seinen neuen Platz,
 * was neu dazukommt, blendet kurz ein. Wegfallende Zeilen verschwinden sofort und ohne Abbild, denn sie können Vertrauliches tragen.
 * `folge` sind die Kennungen in ihrer Reihenfolge; die Zeilen tragen dieselbe Kennung als `data-wandert`.
 */
export function Listenweg({ folge, className, children }: { folge: string; className?: string; children: ReactNode }) {
  const kasten = useRef<HTMLDivElement>(null);
  return (
    <div ref={kasten} data-zug="ruhig" className={className}>
      <Wandern kasten={kasten} anlass={folge}>
        {children}
      </Wandern>
    </div>
  );
}
