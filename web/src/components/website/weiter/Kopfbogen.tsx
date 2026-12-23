import type { CSSProperties } from 'react';
import { stern } from '@/lib/ornament/stern';
import { wandZeichnung, type Wand } from '@/lib/ornament/wand';
import { Gitter } from '../ornament/Gitter';
import { Gegenstand } from './Gegenstand';
import { aufSims, KOPFSZENEN, OEFFNUNG, type Bogenform, type Kopfszene } from './koepfe';
import { TUERZIELE } from './ziele';

const HOCH = 320;
const rund = (form: Bogenform) => form === 'rund' || form === 'stern';

/** Dieselbe Form als Ausschnitt des Raums */
const ausschnitt = (form: Bogenform): CSSProperties => ({
  maskImage: `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 ${rund(form) ? 100 : HOCH}' preserveAspectRatio='xMidYMin slice'><path d='${OEFFNUNG[form]}'/></svg>`,
  )}")`,
});

/** Mauer um die Öffnung, von außen nach innen: Stein, Messing, Holz der Tür mit Einlage */
function Mauer({ form, rahmen }: Pick<Kopfszene, 'form' | 'rahmen'>) {
  const d = OEFFNUNG[form];
  return (
    <svg viewBox={`0 0 100 ${HOCH}`} className="kopfbogen-mauer" strokeLinejoin="miter" strokeMiterlimit="6" fill="none">
      {rahmen === 'portal' ? (
        <>
          <path d={`M-17 ${HOCH}V-24H117V${HOCH}z`} className="kopfbogen-schatten" />
          <path d={`M-17 ${HOCH}V-24H117V${HOCH}z`} className="kopfbogen-stein" stroke="none" />
          <path d={`M-12.500 ${HOCH}V-14H112.500V${HOCH}z`} className="kopfbogen-holz" stroke="none" />
          {/* Zwickel: je ein Stern mit Kern, die Leiste läuft rundherum */}
          <path d={`M-9.500 ${HOCH}V-11H109.500V${HOCH}`} className="kopfbogen-einlage" strokeWidth="1.4" />
          {[3, 97].map((x) => (
            <g key={x} transform={`translate(${x} 2)`}>
              <path d={stern(8, 8, 6.1)} className="kopfbogen-einlage-voll" />
              <path d={stern(8, 3.6, 2.8)} className="kopfbogen-holz" />
            </g>
          ))}
          {/* Gesims */}
          <path d="M-22-32H122L117-24H-17z" className="kopfbogen-stein" />
          <path d="M-20.500-29.500H120.500" className="kopfbogen-gold" strokeWidth="1.6" />
          <path d={d} className="kopfbogen-stein-strich" strokeWidth="13" />
          <path d={d} className="kopfbogen-gold" strokeWidth="5" />
        </>
      ) : (
        <>
          <path d={d} className="kopfbogen-schatten" strokeWidth="27" />
          <path d={d} className="kopfbogen-stein-strich" strokeWidth="27" />
          {rahmen === 'ablaq' ? (
            <>
              <path d={d} className="kopfbogen-holz-strich" strokeWidth="24" strokeDasharray="8.700 8.700" />
              <path d={d} className="kopfbogen-gold" strokeWidth="6" />
            </>
          ) : (
            <>
              <path d={d} className="kopfbogen-gold" strokeWidth="21" />
              <path d={d} className="kopfbogen-holz-strich" strokeWidth="18" />
              <path d={d} className="kopfbogen-einlage" strokeWidth="9" />
              <path d={d} className="kopfbogen-holz-strich" strokeWidth="6.600" />
            </>
          )}
        </>
      )}
    </svg>
  );
}

/** Glaslampe an der Kette, mit ihrem Lichthof */
function Lampe({ x, y = 0 }: { x: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cy="52" r="34" className="kopfbogen-hof" />
      <circle cy="52" r="21" className="kopfbogen-hof" />
      <path d="M0-4V38M-6.500 45 0 34 6.500 45" fill="none" strokeWidth="1.2" className="stroke-gold" />
      <path d="M-7 44H7L3.800 51C9 54 9.500 61 5 65H-5C-9.500 61-9 54-3.800 51z" className="fill-lampe stroke-gold" strokeWidth="1.2" />
      <path d="M-3 65H3L4.500 68.500H-4.500z" className="fill-gold" />
      <path d={stern(8, 3.4, 2.6)} transform="translate(0 58)" className="fill-koralle" />
    </g>
  );
}

function Licht({ form, licht }: Pick<Kopfszene, 'form' | 'licht'>) {
  if (licht === 'gitter')
    return (
      <span className="kopfbogen-licht" data-art="gitter">
        <Gitter art="acht" groesse={44} winkel={67.5} strich={5} className="size-full" />
      </span>
    );
  if (licht === 'strahlen' || licht === 'schraeg') return <span className="kopfbogen-licht" data-art={licht} />;
  return (
    <svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMin meet" className="kopfbogen-licht" data-art={licht}>
      {licht === 'lampe' ? (
        (form === 'doppel' ? [23, 77] : [50]).map((x) => <Lampe key={x} x={x} y={form === 'doppel' ? -14 : 0} />)
      ) : licht === 'sonne' ? (
        <>
          <circle cx="50" cy="78" r="60" className="kopfbogen-hof" />
          <circle cx="50" cy="78" r="44" className="kopfbogen-hof" />
          <path d={stern(16, 29, 25)} transform="translate(50 78)" className="fill-lampe" />
        </>
      ) : licht === 'fenster' ? (
        // Sonnenfleck eines Fensters an der Wand gegenüber: vier Scheiben, der Bogen obenauf
        <path
          d="M8 74V56C8 45 15 39 24 32V74zM29 74V32C38 39 45 45 45 56V74zM8 79H24V104H8zM29 79H45V104H29z"
          className="kopfbogen-fleck"
        />
      ) : null}
    </svg>
  );
}

/** Zwei Flügel, nach innen aufgeschlagen */
function Fluegel() {
  return (
    <svg viewBox={`0 0 100 ${HOCH}`} className="kopfbogen-mauer" fill="none">
      {[1, -1].map((s) => (
        <g key={s} transform={s < 0 ? 'translate(100 0) scale(-1 1)' : undefined}>
          <path d={`M0 0V${HOCH}H16V30z`} className="kopfbogen-holz" />
          <path d={`M3 52 13 58V${HOCH}H3z`} className="kopfbogen-feld" />
          <path d={`M3 52 13 58V${HOCH}M3 52V${HOCH}M3 112 13 114M3 118 13 120`} className="kopfbogen-einlage" strokeWidth="1.2" />
          <path d={`M16 24V${HOCH}`} className="kopfbogen-einlage" strokeWidth="1.6" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Bogen im Seitenkopf (ADR 0055, Welle 15): Wer durch die Tür von „Weiter mit“ geht, kommt hier an – derselbe Gegenstand steht
 * im selben Raumton, der Bogen der neuen Seite wächst um ihn herum (`data-tor` in `WeiterMit`). Umriss, Mauer und Licht hat jede
 * Seite für sich (`koepfe.ts`). `kante`: Unter dem Kopf beginnt eine farbige Fläche. Ohne Text und ohne Skript; nichts, wenn die Seite keinen Bogen hat.
 */
export function Kopfbogen({ seite, kante = false }: { seite: string; kante?: boolean }) {
  const szene = KOPFSZENEN[seite];
  const ziel = TUERZIELE[seite];
  if (!szene || !ziel) return null;
  const { form, rahmen, platz, licht, verdeckt } = szene;
  // Auf einen Einbau fällt das Licht von vorn, sonst liegt es auf der Wand dahinter
  const faelltDarauf = platz === 'voll' && licht === 'schraeg';
  const ding = <Gegenstand name={ziel.ding} className="kopfbogen-ding" />;
  return (
    <div
      aria-hidden
      data-kopfbogen={seite}
      data-tuer={ziel.tuer}
      data-raum={ziel.raum}
      data-form={form}
      data-rahmen={rahmen}
      data-platz={platz}
      data-lichtart={licht}
      data-sims={aufSims(seite, kante) || undefined}
      data-taglicht=""
      className="kopfbogen"
      style={verdeckt ? ({ '--verdeckt-tel': `${verdeckt[0]}rem`, '--verdeckt': `${verdeckt[1]}rem` } as CSSProperties) : undefined}
    >
      <div className="kopfbogen-bau">
        <Mauer form={form} rahmen={rahmen} />
        <div className="kopfbogen-raum" style={ausschnitt(form)}>
          {faelltDarauf ? null : <Licht form={form} licht={licht} />}
          {licht === 'tuer' ? <Fluegel /> : null}
          {platz === 'haengt' ? <span className="kopfbogen-kette" /> : null}
          {platz === 'davor' ? null : ding}
          {faelltDarauf ? <Licht form={form} licht={licht} /> : null}
        </div>
      </div>
      {aufSims(seite, kante) ? <span className="kopfbogen-sims" /> : null}
      {platz === 'davor' ? ding : null}
    </div>
  );
}

/** Untere Hälfte des Achtsterns auf 100 Einheiten: Was darunter liegt, gehört schon zur folgenden Fläche */
const STERNKANTE = `M0 350${Array.from({ length: 9 }, (_, i) => {
  const w = Math.PI - (Math.PI * i) / 8;
  const r = i % 2 ? 38.7 : 50.6;
  return `L${(50 + r * Math.cos(w)).toFixed(1)} ${(350 + r * Math.sin(w)).toFixed(1)}`;
}).join('')}V402H0z`;

/** Die Kante des Kopfs noch einmal vor dem Bogen: Er steht hinter ihr wie hinter einer Brüstung */
export function Kopfkante({ wand, farbe }: { wand?: Wand; farbe: string }) {
  const w = wand ? wandZeichnung(wand, [1, 3, 5, 7], true) : null;
  return (
    <svg aria-hidden="true" viewBox="0 0 3600 400" preserveAspectRatio="xMinYMin slice" className="kopfbogen-kante">
      <defs>
        <pattern id="kopfkante" width={w?.breite ?? 100} height="400" patternUnits="userSpaceOnUse">
          <path d={w?.rand ?? STERNKANTE} strokeWidth={w ? 1 : 0} style={{ fill: farbe, stroke: farbe }} />
        </pattern>
      </defs>
      <rect width="3600" height="400" fill="url(#kopfkante)" />
      <rect y="398.500" width="3600" height="4" style={{ fill: farbe }} />
    </svg>
  );
}
