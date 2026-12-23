import '@/app/gestaltung/ranke.css';
import type { CSSProperties } from 'react';
import { klassen } from '@/lib/klassen';
import { BLATT, HATAYI, kranz, ranke, type Bluetenart } from '@/lib/ornament/ranke';

/** Farben der Ranke: Stängel, zwei Blattfarben, drei Blütenschichten */
const TOENE = {
  /** Weiß und Minze auf Dunkelgrün */
  hell: ['papier', 'papier', 'minze', 'papier', 'minze', 'gold'],
  /** Grün in zwei Stufen, Blüten in Koralle und Gold, auf Papier */
  papier: ['gruen-800', 'gruen-700', 'salbei', 'koralle', 'papier', 'gold'],
  /** Gold auf Tiefgrün wie ein Buchkopf (Tezhip) */
  gold: ['gold', 'gold', 'gruen-100', 'gold', 'gruen-950', 'gold'],
} as const;

function Bluete({ art, farben }: { art: Bluetenart; farben: readonly string[] }) {
  const [a, b, c] = farben.map((f) => `var(--color-${f})`);
  if (art === 'hatayi')
    return (
      <>
        {HATAYI.map((d, i) => (
          <path key={i} d={d} fill={[a, b, c][i]} />
        ))}
      </>
    );
  const n = art === 'penc' ? 6 : 8;
  return (
    <>
      <path d={kranz(n, 88, 46)} fill={a} />
      <path d={kranz(n, 60, 30, Math.PI / n)} fill={b} />
      <circle r={20} fill={c} />
    </>
  );
}

/**
 * Ranke als Fries (ADR 0055): die Pflanze neben der Geometrie. Stängel, Blätter und Blüten kommen aus `lib/ornament/ranke`,
 * jede Saat ergibt andere Blätter. Rein dekorativ, nie hinter Text. Wächst beim Rollen (`ranke` in gestaltung/ranke.css).
 */
export function Ranke({
  saat,
  anzahl = 8,
  r = 100,
  neigung,
  ton = 'hell',
  senkrecht = false,
  ohneBluete = false,
  anpassung = 'xMinYMid slice',
  className,
}: {
  saat: string;
  anzahl?: number;
  r?: number;
  neigung?: number;
  ton?: keyof typeof TOENE;
  /** Wächst von oben nach unten statt von links nach rechts */
  senkrecht?: boolean;
  /** Das Herz der Kreise bleibt frei, z. B. für Nummern */
  ohneBluete?: boolean;
  /** `preserveAspectRatio`: Der Fries füllt seine Fläche und wird am Ende beschnitten */
  anpassung?: string;
  className?: string;
}) {
  const f = ranke({ anzahl, r, neigung, saat });
  const [stiel, blatt, blatt2, ...bluete] = TOENE[ton];
  const farbe = (n: string) => `var(--color-${n})`;
  return (
    <svg
      aria-hidden="true"
      viewBox={senkrecht ? `0 0 ${f.hoehe} ${f.laenge}` : `0 0 ${f.laenge} ${f.hoehe}`}
      preserveAspectRatio={anpassung}
      className={klassen('ranke', className)}
      style={{ '--n': anzahl } as CSSProperties}
    >
      <g transform={senkrecht ? `translate(${f.hoehe} 0) rotate(90)` : undefined}>
        <g fill="none" stroke={farbe(stiel)} strokeLinecap="round">
          <path d={f.stamm} strokeWidth={r * 0.05} pathLength={1} className="ranke-stamm" />
          {f.glieder.map((g, i) => (
            <path
              key={i}
              d={g.zweig}
              strokeWidth={r * 0.036}
              pathLength={1}
              className="ranke-zweig"
              style={{ '--i': i } as CSSProperties}
            />
          ))}
        </g>
        {f.glieder.map((g, i) => (
          <g key={i} className="ranke-glied" style={{ '--i': i } as CSSProperties}>
            {g.blaetter.map((b, j) => (
              <path
                key={j}
                d={BLATT[b.art]}
                transform={`translate(${b.x} ${b.y}) rotate(${b.winkel}) scale(${(b.groesse / 100).toFixed(3)} ${((b.groesse / 100) * b.seite).toFixed(3)})`}
                fill={farbe(j % 3 === 1 ? blatt2 : blatt)}
              />
            ))}
            {ohneBluete ? null : (
              <g transform={`translate(${g.mitte.join(' ')}) rotate(${g.bluete.winkel}) scale(${(g.bluete.groesse / 100).toFixed(3)})`}>
                <Bluete art={g.bluete.art} farben={bluete} />
              </g>
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}
