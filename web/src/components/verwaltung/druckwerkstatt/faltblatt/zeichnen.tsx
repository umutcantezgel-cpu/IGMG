import type { ReactNode } from 'react';
import { hankin, type OrnamentArt, pfad, type Punkt, VORLAGEN, type Vorlage } from '@/lib/ornament/geometrie';

/** Farbe aus den Tokens der Website */
export const f = (name: string) => `var(--color-${name})`;

export type Rechteck = readonly [x: number, y: number, b: number, h: number];
export const rechteck = ([x, y, b, h]: Rechteck) => `M${x} ${y}h${b}v${h}h${-b}Z`;

const n = (z: number) => z.toFixed(1);
const bogen = (x: number, y: number, b: number) => {
  const p = (u: number, v: number) => `${n(x + u * b)} ${n(y + v * b)}`;
  return {
    links: `C${p(0, 0.31)} ${p(0.13, 0.2)} ${p(0.29, 0.1425)}C${p(0.4, 0.1)} ${p(0.47, 0.065)} ${p(0.5, 0)}`,
    rechts: `C${p(0.53, 0.065)} ${p(0.6, 0.1)} ${p(0.71, 0.1425)}C${p(0.87, 0.2)} ${p(1, 0.31)} ${p(1, 0.475)}`,
  };
};
/** Osmanischer Spitzbogen wie am Tor der Website (`start/Portal.tsx`), unten gerade */
export function kiel(x: number, y: number, b: number, h: number): string {
  const { links, rechts } = bogen(x, y, b);
  return `M${n(x)} ${n(y + h)}V${n(y + 0.475 * b)}${links}${rechts}V${n(y + h)}Z`;
}
/** Nur die rechte Hälfte des Bogens: der Schatten einer Muqarnas-Zelle */
export const kielHalb = (x: number, y: number, b: number, h: number) =>
  `M${n(x + b / 2)} ${n(y + h)}V${n(y)}${bogen(x, y, b).rechts}V${n(y + h)}Z`;

/** Gestufte Nische wie auf Reihenteppichen; `stufen` Treppen von `sb` × `sh` je Seite */
export function stufennische(x: number, y: number, b: number, h: number, stufen: number, sb: number, sh: number): string {
  const auf = Array.from({ length: stufen }, () => `v${-sh}h${sb}`).join('');
  const ab = Array.from({ length: stufen }, () => `h${sb}v${sh}`).join('');
  return `M${x} ${y + h}V${y + stufen * sh}${auf}V${y}H${x + b - stufen * sb}${ab}V${y + h}Z`;
}

/**
 * Sternmuster aus einzelnen Formen: Ein Füllmuster (`pattern`) rastert Chrome im PDF mit 72 dpi, darum steht hier jede Kachel
 * als eigener Verweis – die Linien bleiben auf Papier scharf. `mitte`: Mitte eines Hauptsterns. `loch`: Bereich, der ohnehin
 * verdeckt ist und leer bleiben darf.
 */
export function Kacheln({
  id,
  art,
  breite,
  winkel,
  feld,
  form,
  mitte,
  loch,
  grund,
  farben,
  linien,
}: {
  id: string;
  art: OrnamentArt;
  breite: number;
  winkel?: number;
  feld: Rechteck;
  /** Umriss, falls die Fläche kein Rechteck ist */
  form?: string;
  mitte: readonly [number, number];
  loch?: Rechteck;
  grund: string;
  farben: readonly string[];
  /** Striche übereinander, breitester zuerst */
  linien: readonly (readonly [farbe: string, staerke: number])[];
}) {
  const v: Vorlage = VORLAGEN[art];
  const s = breite / v.w;
  const hoehe = v.h * s;
  const w = winkel ?? v.winkel[Math.floor(v.winkel.length / 2)]!;
  const arten = [...new Set(v.polys.map((q) => q.art))];
  const zuege = v.polys.map((q) => ({
    farbe: farben[Math.min(arten.indexOf(q.art), farben.length - 1)]!,
    d: hankin(q.p, w)
      .map((z) => pfad(z.map((p): Punkt => [p[0] * s, p[1] * s])))
      .join(''),
  }));
  const alle = v.polys.flatMap((q) => q.p.map((p): Punkt => [p[0] * s, p[1] * s]));
  const spanne = (k: 0 | 1) => [Math.min(...alle.map((p) => p[k])), Math.max(...alle.map((p) => p[k]))] as const;
  const [l, r] = spanne(0);
  const [o, u] = spanne(1);
  const plaetze = (von: number, laenge: number, start: number, schritt: number, klein: number, gross: number) => {
    const aus: number[] = [];
    for (let i = Math.ceil((von - start - gross) / schritt); start + i * schritt + klein < von + laenge; i++) aus.push(start + i * schritt);
    return aus;
  };
  const [x, y, b, h] = feld;
  const orte = plaetze(y, h, mitte[1], hoehe, o, u)
    .flatMap((py) => plaetze(x, b, mitte[0], breite, l, r).map((px) => [px, py] as const))
    .filter(([px, py]) => !loch || !(px + l >= loch[0] && px + r <= loch[0] + loch[2] && py + o >= loch[1] && py + u <= loch[1] + loch[3]));
  return (
    <g>
      <clipPath id={`${id}-f`}>
        <path d={form ?? rechteck(feld)} />
      </clipPath>
      <defs>
        <g id={id} strokeLinejoin="round">
          {zuege.map((z, i) => (
            <path key={i} d={z.d} fill={f(z.farbe)} />
          ))}
          {linien.map(([farbe, staerke], i) => (
            <path key={i} d={zuege.map((z) => z.d).join('')} fill="none" stroke={f(farbe)} strokeWidth={staerke} />
          ))}
        </g>
      </defs>
      <g clipPath={`url(#${id}-f)`}>
        <path d={form ?? rechteck(feld)} fill={f(grund)} />
        {orte.map(([px, py]) => (
          <use key={`${px}|${py}`} href={`#${id}`} x={n(px)} y={n(py)} />
        ))}
      </g>
    </g>
  );
}

/** Türfeld nach Kündekâri (Vorbild `ornament/Holzfeld`): Holzstücke, dazwischen Leisten mit dunkler Nut und goldenem Steg */
export function Holz({
  id,
  groesse,
  ...rest
}: {
  id: string;
  groesse: number;
  feld: Rechteck;
  form?: string;
  mitte: readonly [number, number];
}) {
  const nut = groesse / 20;
  return (
    <Kacheln
      id={id}
      art="tuer72"
      breite={groesse}
      grund="gruen-800"
      farben={['koralle', 'tuerkis', 'gruen-700']}
      linien={[
        ['gruen-950', nut * 0.9],
        ['gold', nut * 0.45],
      ]}
      {...rest}
    />
  );
}

export function Reihe({ n: anzahl, children }: { n: number; children: (i: number) => ReactNode }) {
  return <>{Array.from({ length: anzahl }, (_, i) => children(i))}</>;
}
