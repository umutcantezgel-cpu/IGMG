import type { CSSProperties } from 'react';
import { BUCHSTABEN, type Buchstabe } from '@/lib/elifbe/alphabet';
import { zeitplan } from '@/lib/elifbe/schreibweg';
import { schreibweg } from '@/lib/elifbe/zuege';
import { glypheVon } from './Schreibweg';

/** Abstand zwischen den beiden Buchstaben und Rand (Schrifteinheiten der Amiri) */
const ABSTAND = 150;
const OBEN = -830;
const HOEHE = 1130;

/**
 * Kopfbild des Elifbe: Elif und Be, riesig auf der Schriftlinie – die beiden Buchstaben, aus denen der Name „Elifbe“
 * besteht. Sie schreiben sich beim ersten Bild einmal selbst (Schreibweg B-17); ohne Bewegung stehen sie fertig da.
 * Rein dekorativ: Die Buchstaben mit ihren Links folgen im Raster.
 */
export function ElifbeBild({ className }: { className?: string }) {
  const paar = BUCHSTABEN.slice(0, 2);
  const [elif, be] = paar;
  const ge = elif && glypheVon(elif.slug);
  const gb = be && glypheVon(be.slug);
  if (!elif || !be || !ge || !gb) return null;
  const breite = gb.vorschub + ABSTAND + ge.vorschub;
  const rand = 40;
  return (
    <svg aria-hidden viewBox={`${-rand} ${OBEN} ${breite + 2 * rand} ${HOEHE}`} className={className}>
      <line
        x1={-rand}
        x2={breite + rand}
        y1={0}
        y2={0}
        className="stroke-tuerkis-hell"
        strokeWidth={5}
        strokeDasharray="22 18"
        strokeLinecap="round"
      />
      <Zeichen b={elif} x={gb.vorschub + ABSTAND} start={150} dauer={420} />
      <Zeichen b={be} x={0} start={650} dauer={900} />
    </svg>
  );
}

function Zeichen({ b, x, start, dauer }: { b: Buchstabe; x: number; start: number; dauer: number }) {
  const g = glypheVon(b.slug);
  if (!g) return null;
  const weg = schreibweg(b);
  const plan = zeitplan(weg, dauer, start);
  const [x1 = 0, y1 = 0, x2 = 0] = g.box;
  const id = `elifbe-bild-${b.slug}`;
  const zuege = [...weg.zuege.map((z, i) => ({ z, t: plan.zuege[i] })), ...weg.punkte.map((z, i) => ({ z, t: plan.punkte[i] }))];
  return (
    <g transform={`translate(${x} 0)`}>
      <mask id={id} maskUnits="userSpaceOnUse" x={-200} y={OBEN} width={1500} height={HOEHE}>
        <g fill="none" className="stroke-weiss" strokeLinecap="round" strokeLinejoin="round">
          {zuege.map(({ z, t }, i) => (
            <path
              key={i}
              d={z.d}
              strokeWidth={z.breite}
              pathLength={1}
              className="schreibweg-zug"
              style={{ '--dauer': `${t?.dauer ?? 0}ms`, '--verzoegerung': `${t?.verzoegerung ?? 0}ms` } as CSSProperties}
            />
          ))}
        </g>
      </mask>
      <g className="fill-weiss/20">
        <path d={g.rumpf} />
        {g.punkte.map((p, i) => (
          <path key={i} d={p} />
        ))}
      </g>
      <g className="fill-weiss" mask={`url(#${id})`}>
        <path d={g.rumpf} />
        {g.punkte.map((p, i) => (
          <path key={i} d={p} />
        ))}
      </g>
      <text
        x={b.slug === 'elif' ? x1 - 40 : (x1 + x2) / 2}
        y={b.slug === 'elif' ? y1 + 60 : y1 - 70}
        textAnchor={b.slug === 'elif' ? 'end' : 'middle'}
        fontSize={92}
        className="fill-tuerkis-hell font-display font-bold"
      >
        {b.elifbe}
      </text>
    </g>
  );
}
