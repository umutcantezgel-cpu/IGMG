import type { Ref } from 'react';
import { type Format, FORMATE, KARTE_BREITE } from './Kartenbild';
import { Schale } from './Schale';

/** Farben des Tischs unter der Schale */
export const TISCHE = ['zypresse', 'salbei', 'gruen-950', 'koralle', 'kobalt'] as const;
export type Tisch = (typeof TISCHE)[number];

const R = 462;

/** Lange Grüße in zwei Zeilen, geteilt am Wortende nächst der Mitte */
function zeilen(text: string): string[] {
  if (text.length < 23) return [text];
  const worte = text.split(' ');
  if (worte.length < 2) return [text];
  const laengen = worte.map((_, i) => worte.slice(0, i + 1).join(' ').length);
  const bis = laengen.reduce(
    (b, l, i) => (i < worte.length - 1 && Math.abs(l - text.length / 2) < Math.abs(laengen[b] - text.length / 2) ? i : b),
    0,
  );
  return [worte.slice(0, bis + 1).join(' '), worte.slice(bis + 1).join(' ')];
}

/** Grußkarte „Schriftschale“: die Schale frei auf ruhigem Tisch, darunter der Gruß noch einmal zum Lesen. */
export function Schalenbild({
  text,
  gruss,
  von,
  tisch,
  format,
  bildtext,
  ref,
}: {
  /** für den Rand, schon durch `lesbar` gegangen */
  text: string;
  gruss: string;
  von: string;
  tisch: Tisch;
  format: Format;
  bildtext: string;
  ref?: Ref<SVGSVGElement>;
}) {
  const hoehe = FORMATE[format];
  const mitte = format === 'status' ? 760 : 552;
  const reihen = zeilen(gruss);
  const groesse = Math.min(reihen.length > 1 ? 74 : 92, 900 / (Math.max(...reihen.map((z) => z.length)) * 0.56));
  const unten = format === 'status' ? 1420 : reihen.length > 1 ? 1135 : 1165;
  const schrift = { fontFamily: 'var(--font-display)', fill: 'var(--color-weiss)' };
  return (
    <svg ref={ref} viewBox={`0 0 ${KARTE_BREITE} ${hoehe}`} role="img" aria-label={bildtext} className="block h-auto w-full">
      <rect width={KARTE_BREITE} height={hoehe} style={{ fill: `var(--color-${tisch})` }} />
      {/* Goldlinien am Rand wie das „cetvel“ um ein Schriftblatt */}
      <g fill="none" style={{ stroke: 'var(--color-gold)' }}>
        <rect x={30} y={30} width={KARTE_BREITE - 60} height={hoehe - 60} strokeWidth={5} />
        <rect x={42} y={42} width={KARTE_BREITE - 84} height={hoehe - 84} strokeWidth={1.5} />
      </g>
      <g transform={`translate(${KARTE_BREITE / 2} ${mitte})`}>
        <Schale key={text} id="gk-schale" text={text} r={R} />
      </g>
      {reihen.map((z, i) => (
        <text
          key={i}
          x={KARTE_BREITE / 2}
          y={unten + i * groesse * 1.12}
          textAnchor="middle"
          fontSize={groesse}
          style={{ ...schrift, fontWeight: 700 }}
        >
          {z}
        </text>
      ))}
      {von ? (
        <text
          x={KARTE_BREITE / 2}
          y={unten + (reihen.length - 1) * groesse * 1.12 + (format === 'status' ? 110 : 84)}
          textAnchor="middle"
          fontSize={von.length > 24 ? 38 : 46}
          style={{ ...schrift, fontWeight: 500 }}
        >
          {von}
        </text>
      ) : null}
    </svg>
  );
}
