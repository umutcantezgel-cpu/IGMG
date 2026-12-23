import { FLAECHEN, FLIESE, flaeche, form, type Glasur } from '@/lib/ornament/werkstatt';

const INNEN = 0.8;

/**
 * Farben wie an einer Palastwand der Seldschuken: weiße Sterne, dazwischen einfarbige Felder in Türkis; Kerne in
 * Kobalt, einzelne in Gold und Ziegelrot. Aus der Lage berechnet, damit Server und Browser dieselbe Wand zeichnen.
 */
function glasur(nr: number): Glasur {
  const { art, zeile, spalte } = flaeche(nr);
  if (art === 'feld') return 'tuerkis';
  if (art === 'stern') return 'papier';
  return (zeile * 3 + spalte * 5) % 7 === 0 ? 'gold' : (zeile + spalte * 3) % 8 === 2 ? 'koralle' : 'kobalt';
}

/** Fliesenwand aus der Fliesenwerkstatt: Wo die Maus entlangfährt, leuchtet die Glasur kurz auf (`glasurspur`). Dekorativ. */
export function Sternwand({ className }: { className?: string }) {
  const rand = FLIESE / 2;
  return (
    <svg
      aria-hidden="true"
      viewBox={`${rand} ${rand} ${6 * FLIESE} ${6 * FLIESE}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <g className="glasurspur stroke-gruen-950" strokeWidth={2} strokeLinejoin="round">
        {Array.from({ length: FLAECHEN }, (_, nr) => {
          const { d, x, y } = form(nr, INNEN);
          return <path key={nr} d={d} transform={`translate(${x} ${y})`} style={{ fill: `var(--color-${glasur(nr)})` }} />;
        })}
      </g>
    </svg>
  );
}
