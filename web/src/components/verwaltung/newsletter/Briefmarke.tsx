import type { ReactNode } from 'react';
import { Fliese } from '@/components/website/ornament/Fliese';
import type { THEMEN } from '@/lib/validierung/formulare/newsletter';

type Thema = (typeof THEMEN)[number];

/** Farbe des Motivs je Thema, auch für die Zeilen der Ausgabenliste */
export const THEMENTON = {
  allgemein: 'zypresse',
  veranstaltungen: 'koralle',
  bildung: 'salbei',
  ramadan: 'nacht',
} as const satisfies Record<Thema, string>;

/** Motiv der Briefmarke eines Themas: immer dieselbe Fliese, damit man das Thema wiedererkennt. Dekorativ. */
export function Markenbild({ thema }: { thema: Thema }) {
  return (
    <span aria-hidden className="relative block aspect-4/3 w-full overflow-clip">
      <Fliese kennung={`newsletter-${thema}`} ton={THEMENTON[thema]} className="absolute inset-0 size-full" />
    </span>
  );
}

/** Briefmarke mit gezahntem Rand (`.sendemarke`): Motiv, darunter Name und was der Aufrufer daran schreibt */
export function Briefmarke({ thema, children }: { thema: Thema; children: ReactNode }) {
  return (
    <span className="sendemarke flex h-full flex-col gap-2 bg-weiss">
      <Markenbild thema={thema} />
      {children}
    </span>
  );
}
