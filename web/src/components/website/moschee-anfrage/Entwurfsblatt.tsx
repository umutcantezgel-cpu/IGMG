'use client';

import '@/app/gestaltung/modell.css';
import { ArrowUp } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { EIGENER_TON } from '@/lib/ornament/entwurf';
import { WAND } from '@/lib/ornament/werkstatt';
import { useEntwurf } from './entwurfstand';

/**
 * Der eigene Entwurf vor der Anfrage: Muster, Farbe und Himmel von oben, daneben Name und Rückweg. Ohne Entwurf steht hier
 * `children`. Das Muster ist dieselbe Zeichnung wie auf dem kleinen Telefon der Werkstatt (`#modell-wand`), das auch von dort
 * hierher fliegt (`fliege`).
 */
export function Entwurfsblatt({ titel, aendern, children }: { titel: string; aendern: string; children: ReactNode }) {
  const entwurf = useEntwurf();
  if (!entwurf) return children;
  const { name, zeile, ton, licht } = entwurf;
  return (
    <div
      data-licht={licht}
      data-ton={ton === EIGENER_TON ? undefined : ''}
      className="entwurfsblatt"
      style={{ '--ton': ton } as CSSProperties}
    >
      <div aria-hidden className="entwurfsblatt-farben">
        <svg
          viewBox={`${WAND * 0.285} 0 ${WAND * 0.43} ${WAND}`}
          preserveAspectRatio="xMidYMid slice"
          data-entwurf-telefon=""
          className="entwurfsblatt-telefon"
        >
          <use href="#modell-wand" />
          <rect x={WAND * 0.38} y={WAND * 0.66} width={WAND * 0.24} height={WAND * 0.22} rx={WAND * 0.045} className="fill-gruen-950" />
          <svg
            x={WAND * 0.42}
            y={WAND * 0.69}
            width={WAND * 0.16}
            height={WAND * 0.16}
            viewBox={`${WAND / 2 - 150} ${WAND / 2 - 150} 300 300`}
            overflow="hidden"
          >
            <use href="#modell-wand" />
          </svg>
        </svg>
      </div>
      <div className="entwurfsblatt-text">
        <p className="text-18">{titel}</p>
        <p className="font-display text-24 leading-tight font-bold text-balance wrap-anywhere md:text-30">{name}</p>
        <p className="text-18 leading-snug">{zeile}</p>
        <a
          href="#modellwerkstatt"
          className="mt-1 inline-flex min-h-12 items-center gap-2 text-18 font-bold text-current underline decoration-(--color-minze) decoration-2 underline-offset-6 hover:decoration-4"
        >
          <ArrowUp aria-hidden className="size-5" />
          {aendern}
        </a>
      </div>
    </div>
  );
}
