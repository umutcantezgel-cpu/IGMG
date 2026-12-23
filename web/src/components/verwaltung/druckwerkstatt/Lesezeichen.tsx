import type { CSSProperties } from 'react';
import {
  blaetter,
  type Farbwahl,
  farbeVon,
  GLASUREN,
  HOECHSTENS,
  schriftImKasten,
  zeilen,
  type Zustand,
} from '@/lib/druckwerkstatt/angaben';
import { BOGEN, e, kasten, Schnittmarken, Seite, Stueck } from './mass';
import { Papierwand } from './Papierwand';

export const LESE_B = 45;
export const LESE_H = 128;
const NISCHE = { x: 4, y: 11, b: LESE_B - 8, h: 74 };
const FORM = BOGEN(NISCHE.b, NISCHE.h);
const KACHEL = NISCHE.b / 2.5;
const RAND_X = (210 - 4 * LESE_B) / 2;
const RAND_Y = (297 - 2 * LESE_H) / 2;

/** Lesezeichen 45 × 128 mm: eine Nische voller Sterne, darunter Spruch und Name, oben das Loch fürs Band */
export function Lesezeichen({ name, spruch, nr, farbe }: { name: string; spruch: string; nr: number; farbe: Farbwahl }) {
  const glasur = farbeVon(farbe, nr);
  const g = GLASUREN[glasur];
  const platz = LESE_B - 8;
  return (
    <div
      className="dw-lesezeichen"
      style={
        {
          '--grund': `var(--color-${g.grund})`,
          '--schrift': `var(--color-${g.schrift})`,
          '--akzent': `var(--color-${g.akzent})`,
        } as CSSProperties
      }
    >
      <svg viewBox={`0 0 ${LESE_B} ${LESE_H}`} aria-hidden="true" className="absolute inset-0 size-full">
        <circle cx={LESE_B / 2} cy={6.5} r={2.4} className="dw-loch" />
      </svg>
      <div style={{ ...kasten(NISCHE.x, NISCHE.y, NISCHE.b, NISCHE.h), clipPath: FORM, background: 'var(--akzent)' }}>
        <div style={{ position: 'absolute', inset: e(0.9), clipPath: FORM }}>
          <Papierwand
            breite={NISCHE.b - 1.8}
            hoehe={NISCHE.h - 1.8}
            kachel={KACHEL}
            ursprung={[(NISCHE.b - 1.8) / 2, NISCHE.h - KACHEL * 1.75]}
            glasur={glasur}
            kennung={`lesezeichen-${nr}`}
            className="size-full"
          />
        </div>
      </div>
      <div className="dw-lesezeichen-text" style={kasten(4, NISCHE.y + NISCHE.h + 3, platz, LESE_H - NISCHE.y - NISCHE.h - 7)}>
        {spruch ? <p style={{ fontSize: e(schriftImKasten(spruch, platz, name ? 13 : 30, 7.5, 3.4).mass) }}>{spruch}</p> : null}
        {name ? <p style={{ fontSize: e(schriftImKasten(name, platz, spruch ? 16 : 30, 9, 3.6).mass) }}>{name}</p> : null}
      </div>
    </div>
  );
}

export function lesezeichenSeiten(a: Zustand['lesezeichen']) {
  const namen = zeilen(a.namen, HOECHSTENS.namen, 40);
  // Ohne Namen wird das Blatt trotzdem voll: acht Lesezeichen zum Verteilen
  const alle = (namen.length ? namen : Array.from({ length: 8 }, () => '')).map((name, nr) => ({ name, nr }));
  const xs = Array.from({ length: 5 }, (_, i) => RAND_X + i * LESE_B);
  const ys = [0, 1, 2].map((i) => RAND_Y + i * LESE_H);
  return blaetter(alle, 8).map((teil, i) => (
    <Seite key={i}>
      {teil.map(({ name, nr }, j) => (
        <Stueck key={nr} x={RAND_X + (j % 4) * LESE_B} y={RAND_Y + Math.floor(j / 4) * LESE_H} b={LESE_B} h={LESE_H}>
          <Lesezeichen name={name} spruch={a.spruch.trim()} nr={nr} farbe={a.farbe} />
        </Stueck>
      ))}
      <Schnittmarken xs={xs} ys={ys} />
    </Seite>
  ));
}
