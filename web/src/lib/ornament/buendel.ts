import { pfad, type Punkt } from './stern';

/** Viele Flächen, wenige Pfade: gleiche Farbe in derselben Lage (und Welle) wird ein Pfad. Höhere Lagen decken tiefere. */
export type Flaechenteil = { p: readonly Punkt[]; farbe: number; lage?: number; welle?: number };
export type Buendel = { d: string; farbe: number; lage: number; welle: number };

export function buendle(teile: readonly Flaechenteil[]): Buendel[] {
  const nach = new Map<string, Buendel>();
  for (const { p, farbe, lage = 0, welle = 0 } of teile) {
    if (p.length < 3) continue;
    const name = `${lage} ${farbe} ${welle}`;
    const da = nach.get(name) ?? { d: '', farbe, lage, welle };
    da.d += pfad(p);
    nach.set(name, da);
  }
  return [...nach.values()].sort((a, b) => a.lage - b.lage);
}
