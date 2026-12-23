'use client';

import { useEffect, useRef, useState } from 'react';

const BREITE = 1920;
const HOEHE = 1080;

/**
 * Der Bildschirm aus dem Gebetsraum im Rahmen (ADR 0055): die echte Anzeige, verkleinert. Kein nachgebautes Bild – was hier
 * steht, steht auch dort. Nur zum Ansehen: Der Rahmen nimmt weder Klicks noch Tastatur an (`inert`), der Weg zur großen
 * Anzeige ist der Knopf daneben.
 */
export function Bildschirm({ titel }: { titel: string }) {
  const huelle = useRef<HTMLDivElement>(null);
  const [faktor, setFaktor] = useState(0);
  useEffect(() => {
    const el = huelle.current;
    if (!el) return;
    const beobachter = new ResizeObserver(([e]) => e && setFaktor(e.contentRect.width / BREITE));
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);
  return (
    <div className="flex w-full flex-col items-center">
      <div className="w-full rounded-md bg-tinte p-2 shadow-s3 md:p-3">
        <div ref={huelle} inert className="relative aspect-video w-full overflow-clip bg-gruen-950">
          {faktor ? (
            <iframe
              src="/gebetszeiten/anzeige"
              title={titel}
              tabIndex={-1}
              width={BREITE}
              height={HOEHE}
              className="absolute top-0 left-0 max-w-none origin-top-left border-0"
              style={{ scale: faktor }}
            />
          ) : null}
        </div>
      </div>
      <span aria-hidden className="h-6 w-16 bg-tinte md:h-8" />
      <span aria-hidden className="h-2 w-2/5 rounded-pill bg-tinte" />
    </div>
  );
}
