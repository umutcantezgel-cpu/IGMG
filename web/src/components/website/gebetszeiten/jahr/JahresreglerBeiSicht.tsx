'use client';

import { type ComponentProps, lazy, Suspense } from 'react';
import type { Jahresregler as Regler } from './Jahresregler';

/** Kennung des Abschnitts (`Jahresbild`), auf den der Regler wartet */
const ORT = 'gz-jahr';

/** Löst sich, sobald der Abschnitt näher kommt; nach einem Seitenwechsel steht er erst kurz nach dem Zeichnen im Dokument */
const inSicht = () =>
  new Promise<void>((fertig) => {
    const suche = () => {
      const ziel = document.getElementById(ORT);
      if (!ziel) return void setTimeout(suche, 200);
      if (typeof IntersectionObserver === 'undefined') return fertig();
      const beobachter = new IntersectionObserver(
        (eintraege) => {
          if (!eintraege.some((e) => e.isIntersecting)) return;
          beobachter.disconnect();
          fertig();
        },
        { rootMargin: '600px' },
      );
      beobachter.observe(ziel);
    };
    suche();
  });

const Spaeter = lazy(async () => {
  if (typeof window !== 'undefined') await inSicht();
  return { default: (await import('./Jahresregler')).Jahresregler };
});

/**
 * Der Server zeichnet das ganze Jahresbild; das Programm dazu lädt erst, wenn jemand hinrollt (JS ≤ 180 kB). Bis dahin lässt React
 * das fertige HTML an der Grenze stehen. Den Platzhalter sieht nur, wer innerhalb der Website hierher wechselt.
 */
export function JahresreglerBeiSicht(props: ComponentProps<typeof Regler>) {
  return (
    <Suspense fallback={<div className="min-h-[46rem]" />}>
      <Spaeter {...props} />
    </Suspense>
  );
}
