'use client';

import { GripVertical } from 'lucide-react';
import type { ComponentProps, ReactNode, RefObject } from 'react';
import { useZiehen } from '@/components/verwaltung/lernen/ziehen';
import { cn } from '@/lib/utils';

type Reihe = { id: string };

/**
 * Eine Reihenfolge durch Ziehen ordnen: Maus, Finger und Stift am Griff (`Zuggriff`), ein Geisterbild folgt dem Zeiger
 * (`Zuggeist`), eine Linie wächst an der Einfügestelle. Beim Ablegen meldet `setze` die alte und die neue Stelle; mit
 * `useWandern` landet die Reihe dort, wo das Geisterbild losgelassen wurde. Ziehen ist nie die einzige Bedienung (WCAG 2.5.7):
 * Die Pfeilknöpfe je Reihe bleiben und leisten dasselbe.
 *
 * `reihe(id)` gehört an das Element der Reihe (es braucht `data-wandert` ohnehin), `griff({ id })` an den Griff.
 */
export function useReihenzug(ids: readonly string[], setze: (von: number, nach: number, geist: Element | null) => void) {
  const { zug, geistRef, griff } = useZiehen<Reihe>({
    darfAblegen: (q, ziel) => ziel !== q.id && ids.includes(ziel),
    ablegen: (q, ziel) => setze(ids.indexOf(q.id), ids.indexOf(ziel), geistRef.current),
    abgebrochen: () => undefined,
  });
  const gezogen = zug ? ids.indexOf(zug.id) : -1;
  return {
    /** Stelle der gezogenen Reihe, sonst -1 */
    gezogen,
    geistRef,
    griff: (id: string) => griff({ id }),
    reihe: (id: string) => ({
      'data-wandert': id,
      'data-ablage': id,
      'data-gezogen': zug?.id === id ? '' : undefined,
      'data-einfuegen': zug?.ziel === id ? (ids.indexOf(id) < gezogen ? 'davor' : 'danach') : undefined,
    }),
  };
}

/** Griff einer Reihe. Nicht im Tab-Weg und für Hilfstechnik verborgen: Dort führen die Pfeilknöpfe. */
export function Zuggriff({ className, children, ...rest }: ComponentProps<'span'>) {
  return (
    <span
      data-griff
      aria-hidden
      {...rest}
      className={cn(
        'grid size-12 shrink-0 cursor-grab touch-none place-items-center rounded-pill text-tinte-3 transition-colors duration-(--dauer-rueckmeldung) select-none hover:bg-gruen-100 hover:text-tinte',
        className,
      )}
    >
      {children ?? <GripVertical className="size-6" />}
    </span>
  );
}

/** Geisterbild am Zeiger, solange gezogen wird (`gezogen >= 0`) */
export function Zuggeist({ geistRef, children }: { geistRef: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  return (
    <div
      ref={geistRef}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-(--ebene-overlay) flex min-h-16 max-w-88 items-center gap-3 bg-gruen-950 px-5 py-3 font-display text-20 leading-tight font-bold text-weiss shadow-s3 motion-safe:-rotate-2"
    >
      {children}
    </div>
  );
}
