import type { CSSProperties, ReactNode } from 'react';
import type { CuzStand } from '@/lib/hatim/dienst';
import { klassen } from '@/lib/klassen';
import { ACHTSTERN, Vorrat } from './Perle';
import './hatim.css';

/**
 * Ein Bett im Cüz-Kasten. Der Stand ist nie nur an der Farbe erkennbar: frei = leeres Bett mit Goldrand, übernommen = gestrichelter
 * Umriss (jemand liest ihn gerade), gelesen = der Stern aus Perlmutt liegt darin. `drehung` lässt jede Perle anders schimmern.
 * `eigen`: Zeichnung im Bett, wenn der Cüz der angemeldeten Person gehört (nur „Mein Bereich“).
 */
export function Bett({
  stand,
  kennung,
  nr,
  eigen,
  className,
}: {
  stand: CuzStand;
  kennung: string;
  nr?: number;
  eigen?: ReactNode;
  className?: string;
}) {
  return (
    <span className={klassen('cuz-bett', `cuz-${stand}`, className)}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        {stand === 'gelesen' ? (
          <g transform={nr ? `rotate(${(nr * 135) % 360})` : undefined}>
            <use href={`#${kennung}-perle`} />
          </g>
        ) : stand === 'vergeben' ? (
          <path d={ACHTSTERN} pathLength="96" className="cuz-strich" />
        ) : (
          <use href={`#${kennung}-bett`} />
        )}
      </svg>
      {eigen}
      {nr ? <span className="cuz-zahl zeit">{nr}</span> : null}
    </span>
  );
}

/** Kasten aus dunklem Holz mit Fadeneinlage und Perlmuttrauten: fünf mal sechs Betten am Telefon, zehn mal drei ab md */
export function Kasten({ kennung, children }: { kennung: string; children: ReactNode }) {
  return (
    <div className="cuz-kasten cuz-perlmutt">
      <Vorrat kennung={kennung} />
      <span aria-hidden className="cuz-rand" />
      <ol className="cuz-betten">{children}</ol>
    </div>
  );
}

export const reihe = (i: number) => ({ '--stelle': i % 10 }) as CSSProperties;
