import type { ReactNode } from 'react';
import { stern } from '@/lib/ornament/stern';

/** Kurze Zahl für Pfade: eine Nachkommastelle, keine Nullen am Ende */
const z = (x: number) => String(Math.round(x * 10) / 10);

/** Osmanischer Spitzbogen wie in `Raumbild`, unten gerade */
export function kiel(x: number, y: number, b: number, h: number): string {
  const p = (u: number, v: number) => `${z(x + u * b)} ${z(y + v * b)}`;
  return `M${x} ${y + h}V${z(y + 0.475 * b)}C${p(0, 0.31)} ${p(0.13, 0.2)} ${p(0.29, 0.1425)}C${p(0.4, 0.1)} ${p(0.47, 0.065)} ${p(0.5, 0)}C${p(0.53, 0.065)} ${p(0.6, 0.1)} ${p(0.71, 0.1425)}C${p(0.87, 0.2)} ${p(1, 0.31)} ${p(1, 0.475)}V${y + h}Z`;
}

/** Beide Hälften des Bogens, jeweils von unten zur Spitze: So sitzen die Steine einer Bogenlinie links und rechts gleich */
export function bogenlinie(x: number, y: number, b: number, h: number): string {
  const p = (u: number, v: number) => `${z(x + u * b)} ${z(y + v * b)}`;
  const haelfte = (s: (u: number) => number) =>
    `M${x + s(0) * b} ${y + h}V${z(y + 0.475 * b)}C${p(s(0), 0.31)} ${p(s(0.13), 0.2)} ${p(s(0.29), 0.1425)}C${p(s(0.4), 0.1)} ${p(s(0.47), 0.065)} ${p(0.5, 0)}`;
  return haelfte((u) => u) + haelfte((u) => 1 - u);
}

/** {8/2}-Stern wie `sternform` an Ort und Stelle */
export function Stern({ x, y, r, f }: { x: number; y: number; r: number; f: string }) {
  return <path d={stern(8, r, r * 0.7654)} transform={`translate(${x} ${y})`} className={f} />;
}

/** Die Seite, die vom Licht abgewandt ist (das Licht kommt immer von links oben) */
export const Schatten = ({ d }: { d: string }) => <path d={d} className="dinge-schatten" />;
/** Glanz auf Glasur, Glas und Messing */
export const Glanz = ({ d }: { d: string }) => <path d={d} className="dinge-glanz" />;
/** Linien ohne Füllung */
export const Linie = ({ d, f, b = 3 }: { d: string; f: string; b?: number }) => (
  <path d={d} fill="none" strokeWidth={b} strokeLinecap="round" strokeLinejoin="round" className={f} />
);
/** Lichthof einer Flamme */
export const Schein = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g className="dinge-schein">
    <circle cx={x} cy={y} r={r} />
    <circle cx={x} cy={y} r={r * 0.68} />
  </g>
);
/** Reihe gleicher Teile als ein einziger Pfad */
export const reihe = (n: number, teil: (i: number) => string) => Array.from({ length: n }, (_, i) => teil(i)).join('');

export type Zeichnung = ReactNode;
