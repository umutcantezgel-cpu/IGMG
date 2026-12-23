/**
 * Muqarnas von unten gesehen (ADR 0055): Kränze aus Nischen treppen sich von außen (tief) nach innen (hoch) zur Kuppel. Jede
 * Nische hat zwei Wände und einen Zapfen; die Zapfen eines Kranzes sitzen genau unter den Bogenspitzen des nächsthöheren.
 * Gerechnet wird je Kranz eine Nische am Ort „12 Uhr“, das Bauteil dreht sie rundum. Einheiten: Mitte (0, 0), Rand etwa 720.
 */
type Kranz = { /** Nischen je Kranz */ zahl: number; /** Radius der Zapfen */ zapfen: number; /** Tiefe des Bogens */ bogen: number };

/** Von innen nach außen: Die Zahl der Nischen verdoppelt sich, damit sie überall etwa gleich groß bleiben */
export const KRAENZE: readonly Kranz[] = [
  { zahl: 8, zapfen: 96, bogen: 62 },
  { zahl: 8, zapfen: 172, bogen: 62 },
  { zahl: 16, zapfen: 234, bogen: 60 },
  { zahl: 16, zapfen: 304, bogen: 62 },
  { zahl: 16, zapfen: 378, bogen: 76 },
  { zahl: 32, zapfen: 462, bogen: 56 },
  { zahl: 32, zapfen: 532, bogen: 60 },
  { zahl: 32, zapfen: 608, bogen: 64 },
  { zahl: 32, zapfen: 692, bogen: 66 },
];
export const RAND = 860;

export type Nische = {
  /** Wände links und rechts der Mitte, dazu der Zapfen in zwei Hälften */
  links: string;
  rechts: string;
  zapfen: string;
  zapfenSchatten: string;
  /** Bogenkante, die golden nachgezogen wird */
  kante: string;
  /** Dieselbe Nische als Ritzzeichnung: Bogen, Mitte und Zapfen */
  plan: string;
};

/** Winkel ab „12 Uhr“ im Uhrzeigersinn */
const punkt = (r: number, winkel: number) => `${(r * Math.sin(winkel)).toFixed(1)} ${(-r * Math.cos(winkel)).toFixed(1)}`;

export function nische(nr: number): Nische {
  const { zahl, zapfen: r, bogen: h } = KRAENZE[nr];
  const aussen = KRAENZE[nr + 1];
  const bis = aussen ? aussen.zapfen + aussen.bogen + 6 : RAND;
  const w = Math.PI / zahl;
  const spitze = punkt(r + h, 0);
  const wand = (s: 1 | -1) => `M${punkt(r, s * w)}Q${punkt(r + h * 0.75, s * w * 0.8)} ${spitze}L${punkt(bis, 0)}L${punkt(bis, s * w)}Z`;
  const fuss = r + h * 0.95;
  const ende = punkt(r + h * 1.45, w);
  const kante = `M${punkt(r, -w)}Q${punkt(r + h * 0.75, -w * 0.8)} ${spitze}Q${punkt(r + h * 0.75, w * 0.8)} ${punkt(r, w)}`;
  return {
    links: wand(-1),
    rechts: wand(1),
    zapfen: `M${punkt(r, w)}L${punkt(fuss, w * 0.74)}L${ende}L${punkt(fuss, w * 1.26)}Z`,
    zapfenSchatten: `M${punkt(r, w)}L${punkt(fuss, w * 1.26)}L${ende}Z`,
    kante,
    plan: `${kante}M${spitze}L${punkt(aussen ? aussen.zapfen : bis, 0)}`,
  };
}

/** Drehung jeder Nische eines Kranzes in Grad: je Kranz um eine halbe Nische versetzt */
export function drehungen(nr: number): number[] {
  const versatz = KRAENZE.slice(1, nr + 1).reduce((summe, k) => summe + 180 / k.zahl, 0);
  return Array.from({ length: KRAENZE[nr].zahl }, (_, i) => Math.round((versatz + (i * 360) / KRAENZE[nr].zahl) * 100) / 100);
}
