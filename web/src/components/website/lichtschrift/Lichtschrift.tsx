import type { CSSProperties } from 'react';
import { lichtschrift } from '@/lib/ornament/lichtschrift';

/**
 * Lichtschrift als SVG-Gruppe: Seile, Schnüre und Lampen in warmem Licht. Die Lampen gehen von links nach rechts an
 * (`lampe`, globals.css). Farben als Variablen im `style`, damit ein gespeichertes Bild sie auflösen kann.
 */
export function Lichtschrift({
  text,
  kasten,
  rand = 0,
  an = true,
}: {
  /** schon durch `lesbar` gegangen */
  text: string;
  kasten: { x: number; y: number; breite: number; hoehe: number };
  /** So weit reichen die Seile über die Schrift hinaus */
  rand?: number;
  /** Lampen beim Erscheinen nacheinander einschalten */
  an?: boolean;
}) {
  const { schritt, zeilen } = lichtschrift(text, kasten, rand);
  return (
    <>
      {zeilen.map((z, i) => (
        <g key={i}>
          <path d={z.seil} fill="none" strokeWidth={Math.max(1.5, schritt * 0.14)} style={{ stroke: 'var(--licht-text-2)' }} />
          <path d={z.schnuere} fill="none" strokeWidth={1} strokeOpacity={0.35} style={{ stroke: 'var(--licht-text-2)' }} />
          {z.lampen.map((l) => (
            <g key={l.nr} className={an ? 'lampe' : undefined} style={an ? ({ '--nr': l.nr } as CSSProperties) : undefined}>
              <circle cx={l.x} cy={l.y} r={schritt * 1.05} fillOpacity={0.1} style={{ fill: 'var(--color-gold)' }} />
              <circle cx={l.x} cy={l.y} r={schritt * 0.62} fillOpacity={0.35} style={{ fill: 'var(--color-gold)' }} />
              <circle cx={l.x} cy={l.y} r={schritt * 0.36} style={{ fill: 'var(--color-lampe)' }} />
            </g>
          ))}
        </g>
      ))}
    </>
  );
}
