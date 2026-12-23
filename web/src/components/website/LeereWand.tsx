import type { ReactNode } from 'react';
import { klassen } from '@/lib/klassen';

/** Achtstern um den Nullpunkt, Radius 50: Die Spitzen berühren die Nachbarn, dazwischen bleibt das Kreuz des Grundes */
const STERN =
  '0-50 14.6-35.4 35.4-35.4 35.4-14.6 50 0 35.4 14.6 35.4 35.4 14.6 35.4 0 50-14.6 35.4-35.4 35.4-35.4 14.6-50 0-35.4-14.6-35.4-35.4-14.6-35.4';
/** Felder der Wand (Spalte, Reihe), die schon glasiert sind */
const GLASIERT = [
  [2, 1, 'fill-kobalt', 'fill-gold'],
  [3, 2, 'fill-tuerkis', 'fill-tuerkis-hell'],
] as const;

/**
 * Leerer Zustand auf öffentlichen Seiten (ADR 0055): eine Wand aus ungebrannten Fliesen, in der die ersten Sterne schon ihre
 * Glasur tragen – hier kommt noch etwas. Das Bild ist Schmuck, die Bedeutung trägt der Text (`children`). Ohne
 * Abhängigkeiten, damit auch Inseln im Browser es nutzen können (K-12).
 */
export function LeereWand({ children, className, status = false }: { children: ReactNode; className?: string; status?: boolean }) {
  return (
    <div
      role={status ? 'status' : undefined}
      className={klassen('leere-wand grid border-y-2 border-tinte md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]', className)}
    >
      <div className="flex flex-col items-start justify-center gap-5 py-10 md:py-16 md:pr-12">{children}</div>
      <svg
        aria-hidden
        viewBox="0 0 500 400"
        preserveAspectRatio="xMidYMid slice"
        className="h-44 w-full max-md:order-first md:h-full md:min-h-88"
      >
        <rect width="500" height="400" className="fill-(--ton-grund)" />
        {Array.from({ length: 20 }, (_, i) => {
          const x = i % 5;
          const y = Math.floor(i / 5);
          const glasur = GLASIERT.find(([a, b]) => a === x && b === y);
          return (
            <g key={i} transform={`translate(${x * 100 + 50} ${y * 100 + 50})`}>
              <polygon
                points={STERN}
                strokeWidth="2"
                className={glasur ? `${glasur[2]} stroke-weiss` : 'fill-(--ton-stern) stroke-(--ton-fuge)'}
              />
              <polygon
                points={STERN}
                transform="scale(0.44) rotate(22.5)"
                strokeWidth="4"
                className={glasur ? glasur[3] : 'fill-none stroke-(--ton-ritz)'}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
