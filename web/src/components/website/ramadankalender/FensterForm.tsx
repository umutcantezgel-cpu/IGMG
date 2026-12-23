import '@/app/gestaltung/fenster.css';
import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/geometrie';

export type Zustand = 'zu' | 'frei' | 'heute' | 'offen';

/** Muster und Mittelstern der Fensterläden; einmal je Seite, `FensterForm` verweist darauf */
export function LadenMuster() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <pattern id="fk-gitter" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d={stern(8, 15, 15 * 0.7654)} transform="translate(15 15)" fill="none" strokeWidth="1.4" className="stroke-weiss/45" />
        </pattern>
        <g id="fk-laden">
          <rect width="120" height="150" fill="url(#fk-gitter)" />
          <path d={stern(8, 43, 33)} transform="translate(60 80)" className="fill-gold" />
          <path d={stern(8, 36, 27.6)} transform="translate(60 80)" className="fill-papier" />
          <path d="M60 0V150" strokeWidth="1.6" className="stroke-tinte/60" />
        </g>
      </defs>
    </svg>
  );
}

/** Ein Fenster der Wand: Kielbogen, Licht, Bild und zwei Läden (dekorativ); den Zustand trägt das Elternelement `.fk-fenster` */
export function FensterForm({ nr, bild }: { nr: number; bild: ReactNode }) {
  return (
    <>
      <span aria-hidden className="fk-schein" />
      <span aria-hidden className="fk-rahmen tor-kiel">
        <span className="fk-innen tor-kiel">
          {bild}
          {(['links', 'rechts'] as const).map((s) => (
            <span key={s} className="fk-laden" data-seite={s}>
              <span>
                <svg viewBox="0 0 120 150" preserveAspectRatio="xMidYMid slice">
                  <use href="#fk-laden" />
                </svg>
                <b>{nr}</b>
              </span>
            </span>
          ))}
        </span>
      </span>
    </>
  );
}
