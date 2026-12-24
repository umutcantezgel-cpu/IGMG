import '@/app/gestaltung/einband.css';
import type { ReactNode } from 'react';
import { kachel, stern } from '@/lib/ornament/geometrie';
import { mandel } from './BuchDeckel';

/** Die Lagen von hinten nach vorn: Papier in Salbei und Tannengrün, außen das Leder in Zypresse. Jede Öffnung ist etwas größer. */
const LAGEN = [
  { name: 'papier', b: 168, h: 262, n: 12, flaeche: 'fill-salbei', linie: 'text-minze', muster: 120, winkel: 56 },
  { name: 'spiegel', b: 194, h: 298, n: 14, flaeche: 'fill-gruen-950', linie: 'text-minze', muster: 170, winkel: 67.5 },
  { name: 'leder', b: 222, h: 336, n: 16, flaeche: 'fill-zypresse', linie: 'text-gold', muster: 160, winkel: 60 },
] as const;

/** Schattenkante der Öffnung auf die Lage dahinter: viele breite, zarte Striche statt eines Filters (bleibt beim Wachsen billig). */
const SCHATTEN = [44, 38, 32, 26, 20, 14, 8];

/**
 * Doublüre (ADR 0055; Vorbild: durchbrochener Innendeckel osmanischer Einbände, hier geometrisch): drei Lagen mit
 * mandelförmiger Öffnung. Beim Rollen wachsen sie verschieden schnell am Blick vorbei, und man tritt durch den Buchdeckel auf
 * die Seite dahinter. Nur CSS (`animation-timeline`); ohne diese Fähigkeit und bei reduzierter Bewegung steht der Deckel
 * offen und rahmt die Seite (`gestaltung/einband.css`). Hinter Koran- und Hadithtext liegt sie nie, auf der Seite stehen Zahlen.
 */
export function Doubluere({ children }: { children: ReactNode }) {
  return (
    <div className="doubluere">
      <div className="doubluere-buehne">
        <div className="doubluere-seite">{children}</div>
        {/* Stempel auf der ersten Seite, solange der Deckel zu ist */}
        <svg aria-hidden="true" viewBox="-200 -300 400 600" className="doubluere-stempel text-gold">
          <path d={mandel(118, 190, 12)} fill="none" stroke="currentColor" strokeWidth={3} />
          <path d={stern(16, 92, 74)} fill="none" stroke="currentColor" strokeWidth={3} />
          <path d={stern(16, 74, 56)} fill="currentColor" />
          <path d={stern(8, 34, 25)} className="fill-gruen-950" />
        </svg>
        {LAGEN.map((l) => {
          const k = kachel('acht', l.muster, l.winkel);
          const loch = mandel(l.b, l.h, l.n);
          return (
            <svg
              key={l.name}
              aria-hidden="true"
              viewBox="-600 -450 1200 900"
              preserveAspectRatio="xMidYMid slice"
              className={`doubluere-lage doubluere-${l.name}`}
            >
              <defs>
                <pattern
                  id={`doubluere-${l.name}`}
                  width={k.breite}
                  height={k.hoehe}
                  patternUnits="userSpaceOnUse"
                  x={-k.breite / 2}
                  y={-k.hoehe / 2}
                >
                  <path d={k.linien} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" className={l.linie} />
                </pattern>
              </defs>
              <g data-taglicht className="text-gruen-950" transform="translate(0 7)">
                {SCHATTEN.map((s) => (
                  <path key={s} d={loch} fill="none" stroke="currentColor" strokeWidth={s} strokeOpacity={0.055} />
                ))}
              </g>
              <path d={`M-900-900H900V900H-900Z${loch}`} fillRule="evenodd" className={l.flaeche} />
              <path d={`M-900-900H900V900H-900Z${loch}`} fillRule="evenodd" fill={`url(#doubluere-${l.name})`} opacity={0.55} />
              <path d={mandel(l.b + 13, l.h + 17, l.n)} fill="none" stroke="currentColor" strokeWidth={1.5} className="text-gold" />
              <path d={loch} fill="none" stroke="currentColor" strokeWidth={6} className="text-gold" />
            </svg>
          );
        })}
      </div>
    </div>
  );
}
