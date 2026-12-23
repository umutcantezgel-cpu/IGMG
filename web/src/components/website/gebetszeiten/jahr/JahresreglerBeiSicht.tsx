'use client';

import { type ComponentProps, lazy, useEffect, useRef, useState } from 'react';
import type { Jahresregler as Regler } from './Jahresregler';

/** Nur für den Server: Dort wartet das Zeichnen auf den Teil */
const VomServer = lazy(() => import('./Jahresregler').then((m) => ({ default: m.Jahresregler })));
const aufDemServer = typeof window === 'undefined';

/**
 * Der Server zeichnet das ganze Jahresbild; das Programm dazu lädt erst, wenn jemand hinrollt (JS ≤ 180 kB). Bis dahin rührt React
 * das fertige HTML nicht an (leeres `dangerouslySetInnerHTML`). Eine Suspense-Grenze täte hier nicht dasselbe: So große Teile
 * lagert React aus und setzt sie erst per Skript ein, ohne JavaScript fehlte das Bild ganz.
 */
export function JahresreglerBeiSicht(props: ComponentProps<typeof Regler>) {
  const huelle = useRef<HTMLDivElement>(null);
  const [Geladen, setGeladen] = useState<typeof Regler | null>(null);
  useEffect(() => {
    const ziel = huelle.current;
    if (!ziel || Geladen) return;
    // Nach einem Wechsel innerhalb der Website kommt kein HTML vom Server: Dann gleich laden
    const sofort = !ziel.firstChild;
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        // Erst laden, dann tauschen: So bleibt keine Lücke
        if (eintraege.some((e) => e.isIntersecting)) void import('./Jahresregler').then((m) => setGeladen(() => m.Jahresregler));
      },
      { rootMargin: sofort ? '3000px' : '600px' },
    );
    beobachter.observe(ziel);
    return () => beobachter.disconnect();
  }, [Geladen]);
  const Teil = aufDemServer ? VomServer : Geladen;
  if (Teil)
    return (
      <div ref={huelle}>
        <Teil {...props} />
      </div>
    );
  return <div ref={huelle} className="empty:min-h-[46rem]" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '' }} />;
}
