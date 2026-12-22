import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';
import { Himmel } from '../website/ornament/Himmel';

/**
 * Bühne der Anmeldeseiten (ADR 0055): der Fliesenhimmel der laufenden Gebetszeit über die ganze Fläche, davor die weiße
 * Tafel mit dem Formular. In der Tafel selbst liegt nie ein Muster. `voll`: füllt den Bildschirm (Verwaltung ohne Kopf).
 */
export function AnmeldeBuehne({ children, voll = false, className }: { children: ReactNode; voll?: boolean; className?: string }) {
  return (
    <div className={klassen('relative isolate overflow-clip bg-licht-1 text-licht-text', voll && 'flex min-h-dvh flex-col', className)}>
      {/* Die Wand bleibt stehen, die Tafel gleitet davor: So behalten die Fliesen auch auf langen Seiten ihre
          Größe. Der helle Horizont (letzte Reihe, trägt keinen Text) liegt unter dem Bildschirmrand. */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="sticky top-0 h-[125dvh] buehne-himmel">
          <Himmel id="anmeldung" auslauf="himmel-auslauf-links" className="max-md:hidden" />
          <Himmel id="anmeldung-t" reihen={[5, 6, 7, 8]} auslauf="himmel-auslauf" className="top-auto h-80 md:hidden" />
        </div>
      </div>
      {children}
    </div>
  );
}

/** Weiße Tafel auf der Bühne: Formular mit Titel (h1). */
export const TAFEL = 'min-w-0 rounded-lg bg-weiss p-6 text-tinte shadow-s3 md:p-10';
