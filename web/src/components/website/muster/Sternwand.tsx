import '@/app/gestaltung/werkstatt.css';
import { blindlinien } from '@/lib/ornament/blindlinien';
import { stern } from '@/lib/ornament/geometrie';
import { FLAECHEN, FLIESE, flaeche, form, type Glasur } from '@/lib/ornament/werkstatt';

const INNEN = 0.8;
/** Kontaktwinkel, bei dem `hankin()` im Achteck genau diesen Stern ergibt (Innenradius 0,8) */
const WINKEL = 40.4;
/** Vier Sternmitten an den Ecken einer Musterkachel */
const ECKEN = [
  [0, 0],
  [FLIESE, 0],
  [0, FLIESE],
  [FLIESE, FLIESE],
] as const;

/**
 * Farben wie an einer Palastwand der Seldschuken: weiße Sterne, dazwischen einfarbige Felder, hier in Salbei; Kerne in
 * Tannengrün, einzelne in Kobalt, Gold und Ziegelrot. Aus der Lage berechnet, damit Server und Browser dieselbe Wand zeichnen.
 */
function glasur(nr: number): Glasur {
  const { art, zeile, spalte } = flaeche(nr);
  if (art === 'feld') return 'salbei';
  if (art === 'stern') return 'papier';
  return (zeile * 3 + spalte * 5) % 7 === 0
    ? 'gold'
    : (zeile + spalte * 3) % 8 === 2
      ? 'koralle'
      : (zeile + spalte) % 3 === 1
        ? 'kobalt'
        : 'gruen-950';
}

/** Bildausschnitt der Wand: `reihen` Fliesen im Quadrat ab der ersten Fliesenmitte */
const ausschnitt = (reihen: number) => {
  const rand = FLIESE / 2;
  return { viewBox: `${rand} ${rand} ${reihen * FLIESE} ${reihen * FLIESE}`, preserveAspectRatio: 'xMidYMid slice' };
};

/** Fliesenwand aus der Fliesenwerkstatt: Wo die Maus entlangfährt, leuchtet die Glasur kurz auf (`glasurspur`). Dekorativ. */
export function Sternwand({ className, reihen = 6 }: { className?: string; reihen?: number }) {
  return (
    <svg aria-hidden="true" {...ausschnitt(reihen)} className={className}>
      <g className="glasurspur stroke-gruen-950" strokeWidth={2} strokeLinejoin="round">
        {Array.from({ length: FLAECHEN }, (_, nr) => {
          const { d, x, y } = form(nr, INNEN);
          return <path key={nr} d={d} transform={`translate(${x} ${y})`} style={{ fill: `var(--color-${glasur(nr)})` }} />;
        })}
      </g>
    </svg>
  );
}

/**
 * Dieselbe Wand vor der Glasur: Netz aus Achtecken und Quadraten, Zirkelkreise, Achsen und die Quadrate im Kern in
 * geritzten Linien, der Stern in Tinte.
 */
export function SternwandZeichnung({ className, reihen = 6 }: { className?: string; reihen?: number }) {
  const b = blindlinien('acht', FLIESE, WINKEL);
  const r = FLIESE / 2;
  return (
    <svg aria-hidden="true" {...ausschnitt(reihen)} className={className}>
      <defs>
        <g id="sw-blind" fill="none">
          {ECKEN.flatMap(([x, y]) =>
            [r * 1.0824, r, r * INNEN, r * 0.56].map((q) => <circle key={`${x}-${y}-${q}`} cx={x} cy={y} r={q} />),
          )}
          <path d={`M0 0L${FLIESE} ${FLIESE}M${FLIESE} 0L0 ${FLIESE}M0 0H${FLIESE}M0 0V${FLIESE}`} />
        </g>
        <pattern id="sw-zeichnung" width={FLIESE} height={FLIESE} patternUnits="userSpaceOnUse" patternTransform={`translate(${r} ${r})`}>
          <use href="#sw-blind" x={0.7} y={0.7} strokeWidth={0.7} className="stroke-weiss" />
          <use href="#sw-blind" strokeWidth={0.7} className="stroke-tinte/45" />
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={b.netz} strokeWidth={1.1} className="stroke-koralle" />
            <path d={b.mitten} strokeWidth={5} className="stroke-koralle" />
            {ECKEN.map(([x, y]) => (
              <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} className="stroke-tinte">
                <path d={stern(8, r, r * INNEN)} strokeWidth={2.4} />
                <path d={stern(8, r * 0.56, r * 0.56 * INNEN, -67.5)} strokeWidth={1.6} />
              </g>
            ))}
          </g>
        </pattern>
      </defs>
      <rect x="0" y="0" width="800" height="800" className="blatt-papier" />
      <rect x="0" y="0" width="800" height="800" fill="url(#sw-zeichnung)" />
    </svg>
  );
}
