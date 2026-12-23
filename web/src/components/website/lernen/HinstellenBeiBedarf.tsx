'use client';

import { lazy, type ReactNode, startTransition, Suspense, useEffect, useRef, useState } from 'react';
import { useInSicht } from '@/lib/zeit/useInSicht';
import type { HinstellenDaten } from './hinstellenTypen';

const lade = () => import('./HinstellenSpiel');
const HinstellenSpiel = lazy(() => lade().then((m) => ({ default: m.HinstellenSpiel })));

/**
 * Die Übung kommt erst, wenn sie in die Nähe des Bildschirms rollt; bis dahin steht dasselbe Bild vom Server. Eingesetzt wird sie als
 * Übergang, wenn ihr Programm schon da ist: React teilt die Arbeit dann in kleine Stücke, und das Rollen ruckelt nicht.
 */
export function HinstellenBeiBedarf({ daten, vorschau }: { daten: HinstellenDaten; vorschau: ReactNode }) {
  const huelle = useRef<HTMLDivElement>(null);
  const nah = useInSicht(huelle);
  const [da, setDa] = useState(false);
  useEffect(() => {
    if (!nah) return;
    // Ohne Netz bleibt das Bild vom Server stehen
    lade().then(
      () => startTransition(() => setDa(true)),
      () => undefined,
    );
  }, [nah]);
  return (
    <div ref={huelle}>
      {da ? (
        <Suspense fallback={vorschau}>
          <HinstellenSpiel daten={daten} />
        </Suspense>
      ) : (
        vorschau
      )}
    </div>
  );
}
