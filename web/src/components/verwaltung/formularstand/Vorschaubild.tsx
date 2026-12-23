import type { ReactNode } from 'react';
import type { BildWahl } from '@/server/queries/verwaltung/medien';

/** Bildfläche der Vorschau: das gewählte Foto, sonst die Zeichnung oder Fliese der Website (`children`). Dekorativ. */
export function Vorschaubild({ bild, children }: { bild: BildWahl | undefined; children: ReactNode }) {
  if (!bild) return children;
  // Verwaltung: Vorschau ohne Bildoptimierung wie im `BildFeld`
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={bild.url} alt="" width={bild.breite} height={bild.hoehe} className="absolute inset-0 size-full object-cover" />;
}
