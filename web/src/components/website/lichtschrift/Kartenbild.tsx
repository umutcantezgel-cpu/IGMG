import type { Ref } from 'react';
import { stern } from '@/lib/ornament/stern';
import { form, GLASUREN, nummer, REIHEN } from '@/lib/ornament/werkstatt';
import { Lichtschrift } from './Lichtschrift';

export const KARTE_BREITE = 1080;
export const FORMATE = { beitrag: 1350, status: 1920 } as const;
export type Format = keyof typeof FORMATE;
/** Lampen leuchten nur im Dunkeln: die drei dunklen Himmel */
export const HIMMEL = ['yatsi', 'imsak', 'aksam'] as const;
export type Himmelszeit = (typeof HIMMEL)[number];

const FLIESE = KARTE_BREITE / REIHEN;
/** {8/2}-Stern wie im Fliesenhimmel */
const INNEN = 0.7654;
const STERN = stern(8, FLIESE / 2, (FLIESE / 2) * INNEN);
const KERN = stern(8, FLIESE * 0.28, FLIESE * 0.28 * INNEN, -67.5);
/** Glasierte Reihen am Fuß der Karte; darüber lösen sich die Sterne in den Himmel auf */
const GLASIERT = 2;
const AUSLAUF = [
  { reihe: 7, sicht: 0.95 },
  { reihe: 6, sicht: 0.7 },
  { reihe: 5, sicht: 0.4 },
] as const;

/** Höhe des freien Himmels über den Fliesen */
export const himmelshoehe = (format: Format) => FORMATE[format] - (GLASIERT + AUSLAUF.length) * FLIESE;

/**
 * Grußkarte als ein SVG: Himmel der gewählten Zeit, Lichtschrift an Seilen, darunter die Fliesenwand. Alle Farben stehen
 * als Variablen im `style` – auf der Seite löst sie der Elternkasten (`data-licht`) auf, beim Speichern `alsBild`.
 */
export function Kartenbild({
  text,
  von,
  farben,
  format,
  schrift,
  bildtext,
  ref,
}: {
  text: string;
  von: string;
  /** Glasuren der Wand (`musterAus`) */
  farben: readonly number[];
  format: Format;
  schrift: string;
  bildtext: string;
  ref?: Ref<SVGSVGElement>;
}) {
  const hoehe = FORMATE[format];
  const himmel = himmelshoehe(format);
  const boden = hoehe - GLASIERT * FLIESE;
  const glasur = (nr: number) => ({ fill: `var(--color-${GLASUREN[farben[nr] ?? 0]})` });
  const spalten = Array.from({ length: REIHEN }, (_, s) => s);
  return (
    <svg ref={ref} viewBox={`0 0 ${KARTE_BREITE} ${hoehe}`} role="img" aria-label={bildtext} className="block h-auto w-full">
      <defs>
        <linearGradient id="gk-himmel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--licht-1)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--licht-2)' }} />
          <stop offset="1" style={{ stopColor: 'var(--licht-3)' }} />
        </linearGradient>
        <clipPath id="gk-wand">
          <path d={`M0 ${boden}H${KARTE_BREITE}V${hoehe}H0z`} />
        </clipPath>
      </defs>
      <rect width={KARTE_BREITE} height={hoehe} fill="url(#gk-himmel)" />
      {AUSLAUF.map(({ reihe, sicht }, i) => (
        <g key={reihe} transform={`translate(0 ${boden - (i + 0.5) * FLIESE})`} opacity={sicht} strokeLinejoin="round" strokeWidth={1.6}>
          {spalten.map((s) => (
            <g key={s} transform={`translate(${(s + 0.5) * FLIESE} 0)`} style={{ stroke: 'var(--licht-linie)' }}>
              <path d={STERN} style={{ fill: `var(--reihe-${reihe})` }} />
              <path d={KERN} style={{ fill: `var(--kern-${reihe})` }} />
            </g>
          ))}
        </g>
      ))}
      <g clipPath="url(#gk-wand)" strokeLinejoin="round" strokeWidth={2.2} style={{ stroke: 'var(--color-gruen-950)' }}>
        {Array.from({ length: GLASIERT + 1 }, (_, i) => i).flatMap((i) =>
          Array.from({ length: REIHEN + 1 }, (_, s) => {
            const nr = nummer({ art: 'feld', zeile: REIHEN - GLASIERT + i, spalte: s });
            return (
              <path
                key={`f${i}-${s}`}
                d={form(nr, INNEN).d}
                transform={`translate(${s * FLIESE} ${boden + i * FLIESE}) scale(${FLIESE / 100})`}
                style={glasur(nr)}
              />
            );
          }),
        )}
        {Array.from({ length: GLASIERT }, (_, i) => i).flatMap((i) =>
          spalten.map((s) => {
            const ort = { zeile: REIHEN - GLASIERT + i, spalte: s };
            return (
              <g key={`s${i}-${s}`} transform={`translate(${(s + 0.5) * FLIESE} ${boden + (i + 0.5) * FLIESE})`}>
                <path d={STERN} style={glasur(nummer({ art: 'stern', ...ort }))} />
                <path d={KERN} style={glasur(nummer({ art: 'kern', ...ort }))} />
              </g>
            );
          }),
        )}
      </g>
      <Lichtschrift
        key={`${text}-${format}`}
        text={text}
        kasten={{ x: 90, y: format === 'status' ? 190 : 60, breite: KARTE_BREITE - 180, hoehe: himmel - (format === 'status' ? 330 : 150) }}
        rand={100}
      />
      {von ? (
        <text
          x={KARTE_BREITE / 2}
          y={himmel - 26}
          textAnchor="middle"
          fontSize={von.length > 24 ? 38 : 46}
          fontWeight={700}
          fontFamily={schrift}
          style={{ fill: 'var(--licht-text)' }}
        >
          {von}
        </text>
      ) : null}
    </svg>
  );
}
