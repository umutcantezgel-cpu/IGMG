'use client';

import '@/app/gestaltung/karalama.css';
import { type RefObject, useLayoutEffect, useRef } from 'react';
import {
  BLATT,
  FEDER,
  goldflitter,
  type Kasten,
  type Platz,
  rohrstrich,
  satz,
  TINTE,
  type Uebungsblatt,
  type Zeichen,
} from '@/lib/elifbe/karalama';

/** Umriss und Punkte der Buchstaben, die auf dem Blatt stehen können */
export type Blattglyphen = Readonly<Record<string, { box: Kasten; punkte: readonly string[] }>>;

export function boxenVon(glyphen: Blattglyphen): Record<string, Kasten> {
  return Object.fromEntries(Object.entries(glyphen).map(([slug, g]) => [slug, g.box]));
}

/** Die eigenen Züge und die gedruckten Punkte eines Buchstabens, in Schrifteinheiten */
function Tinte({ zeichen, punkte }: { zeichen: Zeichen; punkte: readonly string[] }) {
  return (
    <>
      {zeichen.z.map((z, i) => (
        <path key={i} d={rohrstrich(z)} strokeWidth={FEDER.kante} strokeLinejoin="round" />
      ))}
      {punkte.map((p) => (
        <path key={p} d={p} strokeWidth={0} />
      ))}
    </>
  );
}

const TINTENFARBE = { fill: 'var(--color-gruen-950)', stroke: 'var(--color-gruen-950)' } as const;
const lage = (p: Platz) => `translate(${p.tx} ${p.ty}) scale(${BLATT.mass})`;
const satt = (i: number) => TINTE[i % TINTE.length];

/** Linien, wie sie der Schreiber vor dem Schreiben ins Papier drückt */
function Linien({ breit = false }: { breit?: boolean }) {
  return (
    <g style={{ stroke: 'var(--color-linie)' }} strokeWidth={breit ? 3 : 1.5}>
      {Array.from({ length: BLATT.zeilen }, (_, i) => (
        <line
          key={i}
          x1={BLATT.links - 30}
          x2={BLATT.rechts + 30}
          y1={BLATT.linie + i * BLATT.abstand}
          y2={BLATT.linie + i * BLATT.abstand}
        />
      ))}
    </g>
  );
}

/**
 * Das ganze Übungsblatt. Erst wenn es voll ist, legen sich der Rand in Tiefgrün und die goldenen Linien darum. Farben stehen als `var()` im
 * `style`: Die Kopie für das Bild ersetzt sie durch feste Werte.
 */
export function Blatt({
  blatt,
  glyphen,
  voll,
  bild,
  ref,
}: {
  blatt: Uebungsblatt;
  glyphen: Blattglyphen;
  voll: boolean;
  bild: string;
  ref?: RefObject<SVGSVGElement | null>;
}) {
  const { plaetze } = satz(
    blatt.zeichen.map((z) => z.b),
    boxenVon(glyphen),
    voll,
  );
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${BLATT.b} ${BLATT.h}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={bild}
      data-taglicht=""
      data-druckbild={voll ? 'band' : undefined}
      className="karalama-blatt"
    >
      <rect width={BLATT.b} height={BLATT.h} style={{ fill: voll ? 'var(--color-gruen-950)' : 'var(--karalama-papier)' }} />
      {voll ? (
        <>
          <path d={goldflitter()} style={{ fill: 'var(--color-gold)' }} />
          <rect x={90} y={90} width={1060} height={1574} style={{ fill: 'var(--karalama-papier)' }} />
          <g fill="none" style={{ stroke: 'var(--color-gold)' }}>
            {[
              [78, 2],
              [106, 5],
              [118, 2],
            ].map(([r = 0, w]) => (
              <rect
                key={r}
                x={r}
                y={r}
                width={BLATT.b - 2 * r}
                height={BLATT.h - 2 * r}
                strokeWidth={w}
                pathLength={1}
                className="linie-zeichnet"
              />
            ))}
          </g>
        </>
      ) : (
        <Linien />
      )}
      {blatt.zeichen.map((z, i) => (
        <g key={i} transform={lage(plaetze[i]!)} opacity={satt(i)} style={TINTENFARBE}>
          <Tinte zeichen={z} punkte={glyphen[z.b]?.punkte ?? []} />
        </g>
      ))}
    </svg>
  );
}

/** Ausschnitt des Streifens: die laufende Zeile ganz, darüber ragen die Buchstaben der vorigen herein */
const FENSTER = { x: 90, b: 1060, ueber: 275, h: 450 };

/**
 * Die laufende Zeile des Blatts unter dem Zeichenfeld. Der neue Buchstabe hebt sich vom Zeichenfeld ab und fliegt klein an seinen Platz;
 * das Papier rückt weiter, wenn eine Zeile beginnt.
 */
export function Streifen({
  blatt,
  glyphen,
  feld,
  fliegt,
  name,
  leer,
}: {
  blatt: Uebungsblatt;
  glyphen: Blattglyphen;
  feld: RefObject<SVGSVGElement | null>;
  /** Der letzte Buchstabe ist eben fertig geworden */
  fliegt: boolean;
  name: string;
  leer: string;
}) {
  const flug = useRef<SVGSVGElement>(null);
  const { plaetze, zeile } = satz(
    blatt.zeichen.map((z) => z.b),
    boxenVon(glyphen),
  );
  const letzter = blatt.zeichen.at(-1);
  const platz = plaetze.at(-1);
  const box = letzter && glyphen[letzter.b]?.box;

  // Der Flug beginnt genau dort und so groß, wie der Buchstabe im Zeichenfeld steht
  useLayoutEffect(() => {
    const m = feld.current?.getScreenCTM();
    const el = flug.current;
    if (!fliegt || !m || !el || !box) return;
    const r = el.getBoundingClientRect();
    const [x = 0, y = 0, rechts = 0] = box;
    el.style.setProperty('--flug-x', `${m.a * x + m.e - r.left}px`);
    el.style.setProperty('--flug-y', `${m.d * y + m.f - r.top}px`);
    el.style.setProperty('--flug-g', String((m.a * (rechts - x)) / r.width));
    el.dataset.fliegt = '';
  }, [fliegt, feld, box]);

  const anteil = (n: number, ganz: number) => `${(n / ganz) * 100}%`;
  return (
    <div className="karalama-streifen" data-taglicht="">
      <svg viewBox={`${FENSTER.x} ${BLATT.linie - FENSTER.ueber} ${FENSTER.b} ${FENSTER.h}`} role="img" aria-label={name}>
        <g className="karalama-papier" style={{ translate: `0 ${-zeile * BLATT.abstand}px` }}>
          <Linien breit />
          {blatt.zeichen.map((z, i) => {
            const p = plaetze[i]!;
            if (p.zeile < zeile - 2) return null;
            return (
              <g key={i} transform={lage(p)} opacity={satt(i)} style={TINTENFARBE}>
                <g className={fliegt && z === letzter ? 'karalama-landet' : undefined}>
                  <Tinte zeichen={z} punkte={glyphen[z.b]?.punkte ?? []} />
                </g>
              </g>
            );
          })}
        </g>
      </svg>
      {blatt.zeichen.length ? null : <p>{leer}</p>}
      {fliegt && letzter && platz && box ? (
        <svg
          ref={flug}
          aria-hidden
          viewBox={`${box[0]} ${box[1]} ${box[2]! - box[0]!} ${box[3]! - box[1]!}`}
          className="karalama-flug"
          style={{
            ...TINTENFARBE,
            left: anteil(platz.tx + box[0]! * BLATT.mass - FENSTER.x, FENSTER.b),
            top: anteil(FENSTER.ueber + box[1]! * BLATT.mass, FENSTER.h),
            width: anteil((box[2]! - box[0]!) * BLATT.mass, FENSTER.b),
          }}
        >
          <g opacity={satt(blatt.zeichen.length - 1)}>
            <Tinte zeichen={letzter} punkte={glyphen[letzter.b]?.punkte ?? []} />
          </g>
        </svg>
      ) : null}
    </div>
  );
}
