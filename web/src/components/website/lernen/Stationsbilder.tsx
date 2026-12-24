import '@/app/gestaltung/ranke.css';
import type { ReactNode } from 'react';
import { glypheVon } from '@/components/website/elifbe/Schreibweg';
import { Linie, Stern } from '@/components/website/ornament/dinge/form';
import { lesepulte } from '@/components/website/weiter/Gegenstaende';

/*
 * Was man an jeder Station lernt, als Zeichnung in ihrem Stern (ADR 0055): 100 × 100, sicher sind die mittleren 70. Alle Formen
 * kommen aus dem, was die Zielseite zeigt. Rein dekorativ.
 */
const Bild = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 100 100" className="size-full">
    {children}
  </svg>
);

/** Elifbe: ein Be, dessen Punkt sich setzt (Umriss der Amiri) */
export function BeBild() {
  const g = glypheVon('be');
  if (!g) return null;
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = g.box;
  return (
    <Bild>
      <g
        transform={`translate(50 50) scale(${(62 / (x2 - x1)).toFixed(4)}) translate(${-(x1 + x2) / 2} ${-(y1 + y2) / 2})`}
        fill="currentColor"
      >
        <path d={g.rumpf} />
        {g.punkte.map((p) => (
          <path key={p.slice(0, 12)} d={p} className="lernstern-punkt" />
        ))}
      </g>
    </Bild>
  );
}

/** Tajwid: drei Linien, wie sie im Koran-Leser unter den Buchstaben laufen (`quran/TajwidBaender`) */
export const LinienBild = () => (
  <Bild>
    <g fill="none" stroke="currentColor" className="lernstern-linien">
      <path d="M22 31H78" strokeWidth={8} pathLength={1} />
      <path d="M18 51q8 -17 16 0t16 0 16 0 16 0" strokeWidth={5} strokeLinecap="round" pathLength={1} />
    </g>
    <path d="M26 71h.01M42 71h.01M58 71h.01M74 71h.01" stroke="currentColor" strokeWidth={8} strokeLinecap="round" />
  </Bild>
);

/** Koran: alle Suren als Pfeiler wie auf `/quran`, von rechts nach links, die Höhe folgt der Verszahl */
export function SurenBild({ verse }: { verse: readonly number[] }) {
  const laengste = Math.max(...verse, 1);
  const b = 64 / verse.length;
  const pfeiler = verse.map((v, i) => {
    const h = (Math.sqrt(v / laengste) * 52).toFixed(1);
    return `M${(82 - (i + 1) * b).toFixed(2)} 76v-${h}h${(b * 0.8).toFixed(2)}v${h}z`;
  });
  return (
    <Bild>
      <path d={pfeiler.join('')} fill="currentColor" className="lernstern-pfeiler" />
      <path d="M16 78H84" stroke="currentColor" strokeWidth={2} />
    </Bild>
  );
}

/** Hifz: ein geschlossenes Buch, das Angebot folgt noch */
export const BuchBild = () => (
  <Bild>
    <path d="M28 22H72a4 4 0 0 1 4 4V72H28a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4Z" className="fill-gruen-800" />
    <path d="M24 70a6 6 0 0 1 6-6H76V78H30a6 6 0 0 1-6-6Z" className="fill-gruen-950" />
    <path d="M30 67H76V75H30a4 4 0 0 1 0-8Z" className="fill-weiss" />
    <Linie d="M32 71H75" f="stroke-linie" b={1} />
    <Linie d="M31 27H70V59H31Z" f="stroke-gold" b={1.4} />
    <Stern x={50.5} y={43} r={11} f="fill-gold" />
    <Stern x={50.5} y={43} r={5.5} f="fill-gruen-800" />
  </Bild>
);

/** Kurse: die Lesepulte des Unterrichts */
export const PulteBild = () => (
  <Bild>
    <g transform="translate(17 12) scale(0.33)">{lesepulte}</g>
  </Bild>
);
