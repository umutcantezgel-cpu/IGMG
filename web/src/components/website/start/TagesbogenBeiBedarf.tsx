'use client';

import { type ComponentProps, lazy, Suspense, useRef } from 'react';
import { useInSicht } from '@/lib/zeit/useInSicht';

const TagesbogenLive = lazy(() => import('./TagesbogenLive').then((m) => ({ default: m.TagesbogenLive })));

/**
 * Tagesbogen erst laden, wenn er in Sicht kommt. Bis dahin halten drei leere Zeilen (Kopf, Zeichnung, Zeiten) den Platz;
 * dieselben Zeiten stehen daneben als Liste.
 */
export function TagesbogenBeiBedarf(props: ComponentProps<typeof TagesbogenLive>) {
  const huelle = useRef<HTMLDivElement>(null);
  const nah = useInSicht(huelle);
  const platz = (
    <div aria-hidden className="@container flex flex-col gap-4">
      <span className="h-8.75" />
      <span className="aspect-16/7" />
      <span className="hidden h-12 @xl:block" />
    </div>
  );
  return (
    <div ref={huelle} data-bogen="">
      {nah ? (
        <Suspense fallback={platz}>
          <TagesbogenLive {...props} />
        </Suspense>
      ) : (
        platz
      )}
    </div>
  );
}
