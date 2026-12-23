import '@/app/gestaltung/werkstatt.css';
import { blindlinien } from '@/lib/ornament/blindlinien';
import { kachel, type OrnamentArt } from '@/lib/ornament/geometrie';
import { Lupe } from './Lupe';

type Farbe = 'papier' | 'zypresse' | 'salbei' | 'minze' | 'kobalt' | 'gold' | 'koralle' | 'gruen-950';

/**
 * Fliesenbild mit Lupe: farbige Glasur und darunter die Zeichnung, beide aus derselben Rechnung (`kachel`, `blindlinien`).
 * Ein Hauptstern steht in der Mitte des Bildes.
 */
export function Musterblatt({
  id,
  art,
  winkel,
  breite,
  bild,
  grund,
  farben,
  className,
}: {
  id: string;
  art: OrnamentArt;
  winkel: number;
  /** Breite einer Kachel in Einheiten des Bildes */
  breite: number;
  /** Maße des Bildes, es füllt seinen Platz (Rand wird beschnitten) */
  bild: readonly [number, number];
  grund: Farbe;
  /** Farbe je Sternfläche, Hauptstern zuerst */
  farben: readonly Farbe[];
  className?: string;
}) {
  const k = kachel(art, breite, winkel);
  const b = blindlinien(art, breite, winkel);
  const [w, h] = bild;
  const maler = { width: k.breite, height: k.hoehe, patternUnits: 'userSpaceOnUse' } as const;
  const rahmen = { viewBox: `${-w / 2} ${-h / 2} ${w} ${h}`, preserveAspectRatio: 'xMidYMid slice' } as const;
  const flaeche = { x: -w, y: -h, width: 2 * w, height: 2 * h };
  return (
    <Lupe
      className={className}
      unten={
        <svg aria-hidden="true" {...rahmen}>
          <defs>
            <g id={`${id}-ritz`} fill="none" strokeWidth={0.9}>
              {b.kreise.map((q) => (
                <circle key={`${q.x} ${q.y} ${q.r}`} cx={q.x} cy={q.y} r={q.r} />
              ))}
              <path d={b.netz} />
            </g>
            <pattern id={`${id}-blatt`} {...maler}>
              <use href={`#${id}-ritz`} x={0.8} y={0.8} className="stroke-weiss" />
              <use href={`#${id}-ritz`} className="stroke-gruen-700" />
              <path d={b.mitten} strokeWidth={5} strokeLinecap="round" className="stroke-koralle" />
              <path d={k.linien} fill="none" strokeWidth={2.2} strokeLinejoin="round" className="stroke-tinte" />
            </pattern>
          </defs>
          <rect {...flaeche} className="blatt-papier" />
          <rect {...flaeche} fill={`url(#${id}-blatt)`} />
        </svg>
      }
    >
      <svg aria-hidden="true" {...rahmen}>
        <defs>
          <pattern id={`${id}-glasur`} {...maler}>
            {k.flaechen.map((d, i) => (
              <path
                key={i}
                d={d}
                strokeWidth={2.2}
                strokeLinejoin="round"
                className="stroke-gruen-950"
                style={{ fill: `var(--color-${farben[i] ?? farben[0]})` }}
              />
            ))}
          </pattern>
        </defs>
        <rect {...flaeche} style={{ fill: `var(--color-${grund})` }} />
        <rect {...flaeche} fill={`url(#${id}-glasur)`} />
      </svg>
    </Lupe>
  );
}
