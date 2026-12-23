import type { CSSProperties } from 'react';
import type { Stufe } from '@/lib/lernapp/kurse';

/** Umriss eines Tors (wie `bogenform`, die auch den Rand des Bildes schneidet) */
const BOGEN = 'M0 125V46C0 30 13 19 29 13.5C40 9.7 47 6 50 0c3 6 10 9.7 21 13.5C87 19 100 30 100 46v79z';
/** Halber Bogen vom Schlussstein bis zum Boden; gespiegelt sitzen die Steine auf beiden Seiten gleich */
const HALB = 'M50 0c-3 6-10 9.7-21 13.5C13 19 0 30 0 46v79';
const STERN = 'M50 60 56 66h8v8l6 6-6 6v8h-8l-6 6-6-6h-8v-8l-6-6 6-6v-8h8z';
const HALB_LINKS = 'translate(0 0)';
const HALB_RECHTS = 'translate(100 0) scale(-1 1)';
/** Augenhöhe: Auf diesen Punkt laufen alle Tore zu */
const AUGE = 104;
/** Jedes Tor steht ein gutes Drittel weiter hinten */
const TIEFE = 0.62;
const WAND = ['fill-gruen-800', 'fill-gruen-950', 'fill-salbei', 'fill-koralle', 'fill-gruen-700'] as const;
const STEIN = [
  'fill-koralle stroke-koralle',
  'fill-gold stroke-gold',
  'fill-gruen-950 stroke-gruen-950',
  'fill-gruen-950 stroke-gruen-950',
  'fill-gold stroke-gold',
] as const;
/** Schlussstein über der Naht der beiden Bogenhälften */
const SCHLUSS = 'M50-10 55 4 50 12 45 4z';

/**
 * Tore hintereinander, eines je Stufe des Kurses: Bögen in zweifarbigem Mauerwerk (Vorbild: Ablaq der Höfe von Damaskus und
 * die Bogenreihen von Córdoba). Am Ende steht Licht. Mit `ziel` geht das Bild durch die Tore bis zur vorgeschlagenen Stufe
 * (`tor-geht`, einmal, nur `scale`; reduziert steht es gleich dort). Schmuck – die Stufe steht daneben als Text.
 */
export function Stufentor({ stufen, namen, ziel }: { stufen: readonly Stufe[]; namen: Record<Stufe, string>; ziel?: Stufe }) {
  const bis = Math.max(0, ziel ? stufen.indexOf(ziel) : 0);
  return (
    <svg aria-hidden viewBox="0 0 100 125" className="block w-full bogenform">
      <g className={bis ? 'stufentor stufentor-geht' : 'stufentor'} style={{ '--nah': TIEFE ** -bis } as CSSProperties}>
        {stufen.map((s, i) => (
          <g key={s} transform={`translate(50 ${AUGE}) scale(${TIEFE ** i}) translate(-50 ${-AUGE})`}>
            <path d={BOGEN} className={WAND[i % WAND.length]} />
            {/* Boden bis zum nächsten Tor */}
            <path d={`M0 125H100V${AUGE + (125 - AUGE) * TIEFE - 0.5}H0z`} className="fill-sand" />
            {[HALB_LINKS, HALB_RECHTS].map((t) => (
              <g key={t} transform={t} fill="none" strokeWidth={i ? 9 : 13} className="[&>path]:fill-none">
                <path d={HALB} className="stroke-weiss" />
                <path d={HALB} strokeDasharray="5 5" className={STEIN[i % STEIN.length]} />
              </g>
            ))}
            <path d={SCHLUSS} strokeWidth={0} className={STEIN[i % STEIN.length]} />
            <text x={50} y={29} textAnchor="middle" className="fill-weiss font-display font-bold" fontSize={namen[s].length > 3 ? 6 : 13}>
              {namen[s]}
            </text>
          </g>
        ))}
        <g transform={`translate(50 ${AUGE}) scale(${TIEFE ** stufen.length}) translate(-50 ${-AUGE})`}>
          <path d={BOGEN} className="fill-lampe" />
          <path d={STERN} className="fill-gold" />
        </g>
      </g>
    </svg>
  );
}
