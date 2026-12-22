import { klassen } from '@/lib/klassen';
import { stern } from '@/lib/ornament/geometrie';

/** Seite einer Raute in Zeichenpunkten; der Außenradius beträgt das 3,08-Fache. */
const S = 78;
const RAND = 246;
const zahl = (n: number) => Number(n.toFixed(2));

/** Ecke V(k, j): Summe von k Einheitsvektoren ab Richtung j · 36° (0° = oben, im Uhrzeigersinn). */
function ecke(k: number, j: number): [number, number] {
  let x = 0;
  let y = 0;
  for (let m = 0; m < k; m++) {
    const w = ((j + m) * Math.PI) / 5;
    x += Math.sin(w) * S;
    y -= Math.cos(w) * S;
  }
  return [zahl(x), zahl(y)];
}

/** 30 Rauten in drei Ringen zu zehn (Rhombenrosette): innen die Tage 1–10, außen 21–30, jeder Ring beginnt oben. */
const FELDER = Array.from({ length: 30 }, (_, i) => {
  const ring = Math.floor(i / 10);
  const j = (i % 10) - (ring === 0 ? 0 : 1);
  const [a, b, c, d] = [ecke(ring, j + 1), ecke(ring + 1, j), ecke(ring + 2, j), ecke(ring + 1, j + 1)];
  return {
    nr: i + 1,
    ring,
    pfad: `M${a.join(' ')}L${b.join(' ')}L${c.join(' ')}L${d.join(' ')}Z`,
    mitte: [zahl((a[0] + c[0]) / 2), zahl((a[1] + c[1]) / 2)] as const,
  };
});
const GLASUR = ['fill-kobalt', 'fill-tuerkis', 'fill-tuerkis-hell'] as const;
const ZIFFER = ['fill-weiss', 'fill-weiss', 'fill-tinte'] as const;

/**
 * Kopfbild der Ramadan-Seite (ADR 0055, Muster 7): der Monat als Rosette aus 30 Fliesen, eine je Fastentag. Vor dem Ramadan
 * ist die Rosette ganz glasiert; läuft er (`heute` > 0), sind die vergangenen Tage glasiert, heute leuchtet golden und die
 * kommenden liegen noch offen. Hat der Monat nur 29 berechnete Tage, bleibt das letzte Feld ohne Zahl. Die Kadir-Nacht ist
 * golden, sobald sie in den Daten steht. Nur Bild (`aria-hidden`): Tag und Beginn stehen als Text daneben.
 */
export function Ramadanrosette({
  tage,
  heute = 0,
  kadir = 0,
  className,
}: {
  /** Anzahl der Fastentage (29 oder 30) */
  tage: number;
  /** Laufender Fastentag, 0 außerhalb des Ramadan */
  heute?: number;
  /** Fastentag der Kadir-Nacht, 0 ohne Angabe */
  kadir?: number;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" viewBox={`${-RAND} ${-RAND} ${2 * RAND} ${2 * RAND}`} className={klassen('overflow-visible', className)}>
      <g strokeLinejoin="round" strokeWidth="5" className="stroke-weiss">
        {FELDER.map((f) => {
          const gold = heute > 0 ? f.nr === heute : f.nr === kadir;
          const offen = f.nr > tage || (heute > 0 && f.nr > heute);
          return <path key={f.nr} d={f.pfad} className={gold ? 'fill-gold' : offen ? 'fill-current/15' : GLASUR[f.ring]} />;
        })}
      </g>
      <g textAnchor="middle" fontSize="25" fontWeight="700" className="font-display">
        {FELDER.filter((f) => f.nr <= tage).map((f) => {
          const gold = heute > 0 ? f.nr === heute : f.nr === kadir;
          const offen = heute > 0 && f.nr > heute;
          return (
            <text key={f.nr} x={f.mitte[0]} y={f.mitte[1] + 9} className={gold ? 'fill-tinte' : offen ? 'fill-current' : ZIFFER[f.ring]}>
              {f.nr}
            </text>
          );
        })}
      </g>
      <path d={stern(10, 34, 21)} strokeWidth="4" strokeLinejoin="round" className="fill-gold stroke-weiss" />
    </svg>
  );
}
