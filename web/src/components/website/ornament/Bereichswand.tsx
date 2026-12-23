import type { CSSProperties } from 'react';
import { klassen } from '@/lib/klassen';
import { wandZeichnung, type Wand } from '@/lib/ornament/wand';

export type { Wand };
const BREITE = 3600;

/**
 * Wand eines Bereichs (ADR 0055): dieselben Farben der Gebetszeit wie `Himmel`, aber je Bereich ein eigenes Sternmuster –
 * Islam zehnzackig, Bildung zwölfzackig, Organisationen achtzackig; Moschee und Startseite behalten Stern und Kreuz.
 */
export function Bereichswand({
  wand,
  id,
  reihen = [1, 3, 5, 7],
  kante,
  auslauf,
  sonne,
  className,
}: {
  wand: Wand;
  id: string;
  /** Farbreihen von oben nach unten wie in `Himmel`; zwei Reihen für den flachen Kopf */
  reihen?: readonly number[];
  /** Farbe der folgenden Fläche: Sie wächst in die Unterkante der Wand hinein */
  kante?: string;
  auslauf?: string;
  sonne?: boolean;
  className?: string;
}) {
  const hoehe = reihen.length * 100;
  // Eine Zeichnungseinheit im Kasten (`himmel-raster` misst seine Höhe)
  const einheit = `(100cqh / ${hoehe})`;
  const w = wandZeichnung(wand, reihen, Boolean(kante));
  const kasten = { viewBox: `0 0 ${BREITE} ${hoehe}`, preserveAspectRatio: 'xMinYMin slice' } as const;
  return (
    <div aria-hidden className={klassen('himmel-raster absolute inset-0 overflow-clip', className)}>
      <div className={klassen('absolute inset-0', auslauf)}>
        <svg {...kasten} className="absolute inset-0 size-full">
          <defs>
            <pattern id={`${id}-f`} width={w.breite} height={hoehe} patternUnits="userSpaceOnUse">
              {w.farben.map(([farbe, d]) => (
                <path key={farbe} d={d} style={{ fill: farbe, stroke: farbe }} strokeWidth="0.6" />
              ))}
            </pattern>
            <pattern id={`${id}-l`} width={w.breite} height={hoehe} patternUnits="userSpaceOnUse">
              <path d={w.linien} fill="none" strokeWidth="1.4" strokeLinejoin="round" style={{ stroke: 'var(--licht-linie)' }} />
            </pattern>
          </defs>
          <rect width={BREITE} height={hoehe} fill={`url(#${id}-f)`} />
        </svg>
        <div className="absolute inset-0 buehne-schein" />
        <svg {...kasten} className="absolute inset-0 size-full buehne-lichtkegel">
          <rect width={BREITE} height={hoehe} fill={`url(#${id}-l)`} />
        </svg>
        {sonne ? (
          // Die Sonne ist ein Hauptstern der Wand: auf ganze Kacheln gerundet, wie in `Himmel`
          <svg
            viewBox="-100 -100 200 200"
            className="himmel-sonne absolute overflow-visible text-licht-glanz"
            style={{
              width: `calc(200 * ${einheit})`,
              height: `calc(200 * ${einheit})`,
              left: `calc(round(var(--buehne-x), ${w.breite} * ${einheit}) - 100 * ${einheit})`,
              top: `calc(${w.sonne - 100} * ${einheit})`,
            }}
          >
            <path d={w.haupt} fill="currentColor" />
          </svg>
        ) : null}
      </div>
      {w.rand ? (
        <svg {...kasten} className="absolute inset-0 size-full">
          <defs>
            <pattern id={`${id}-r`} width={w.breite} height={hoehe} patternUnits="userSpaceOnUse">
              <path d={w.rand} strokeWidth="1" style={{ fill: kante, stroke: kante } as CSSProperties} />
            </pattern>
          </defs>
          <rect width={BREITE} height={hoehe} fill={`url(#${id}-r)`} />
          {/* Kein Haar vom Grund unter der Wand, wenn der Kasten krumme Pixel hat */}
          <rect y={hoehe - 1.5} width={BREITE} height="4" style={{ fill: kante }} />
        </svg>
      ) : null}
    </div>
  );
}
