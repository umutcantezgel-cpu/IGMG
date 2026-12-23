'use client';

import '@/app/gestaltung/zelt.css';
import { klassen } from '@/lib/klassen';
import { type Stand, standVon, type Zeitraum } from '@/lib/termine/stand';
import { useJetzt } from '@/lib/zeit/useJetzt';

/**
 * „heute“, „läuft gerade“, „hat begonnen“ oder „ist vorbei“: rechnet im Browser, damit die Seite statisch bleibt, und steht nur da,
 * wenn es gerade stimmt. Fehlt ein Wort in `worte`, bleibt es in diesem Zustand still. `data-stand` färbt das Feld der Zeltwand.
 */
export function Terminstand({
  von,
  bis,
  ganztaegig,
  worte,
  className,
}: Zeitraum & { ganztaegig?: boolean; worte: Partial<Record<Stand, string>>; className?: string }) {
  const jetzt = useJetzt();
  const stand = jetzt && standVon(jetzt.getTime(), { von, bis }, ganztaegig);
  const wort = stand && worte[stand];
  if (!wort) return null;
  return (
    <strong
      data-stand={stand}
      className={klassen('terminstand inline-flex items-center gap-2 rounded-pill px-4 py-1 text-18 leading-snug font-bold', className)}
    >
      <span aria-hidden className="size-3 shrink-0 bg-current sternform" />
      {wort}
    </strong>
  );
}
