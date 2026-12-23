import type { ReactNode } from 'react';
import { Fliese, type FliesenTon } from '@/components/website/ornament/Fliese';
import { cn } from '@/lib/utils';

/** Titel einer Zeile mit der Fliese des Beitrags – dieselbe Kennung und Farbe wie auf der Website, so erkennt man ihn wieder. */
export function BeitragsTitel({
  kennung,
  ton,
  blass = false,
  klein = false,
  children,
}: {
  kennung: string;
  ton?: FliesenTon;
  /** Vergangen, Entwurf oder Papierkorb: die Fliese tritt zurück */
  blass?: boolean;
  klein?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="flex items-center gap-4">
      <span aria-hidden className={cn('relative shrink-0 overflow-clip', klein ? 'size-16' : 'size-20', blass && 'opacity-45 grayscale')}>
        <Fliese kennung={kennung} ton={ton} className="absolute inset-0 size-full" />
      </span>
      <span className="flex min-w-0 flex-col items-start gap-1 font-display text-20 leading-tight font-bold text-balance">{children}</span>
    </span>
  );
}

/** Farbfamilie eines Termins wie in `website/veranstaltungen/TerminZeile` */
export const terminTon = (organisation: 'at' | 'kt' | 'gt' | 'kgt' | null): FliesenTon =>
  organisation === 'at' ? 'gruen' : (organisation ?? 'bunt');
