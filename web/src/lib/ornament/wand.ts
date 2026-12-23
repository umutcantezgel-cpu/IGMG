/**
 * Die vier Wände der Website (ADR 0055): Jeder Bereich hat sein eigenes Sternmuster, die Farben kommen von der Gebetszeit
 * (`--reihe-n` Hauptstern, `--kreuz-n` Zwischenfeld, `--kern-n` Mitte). Moschee und Startseite tragen Stern und Kreuz wie
 * `Himmel`. Rechnung nur auf dem Server; im Browser kommen fertige Pfade an.
 */
import { kachelFelder, pfad, stern, type OrnamentArt, type Punkt } from './geometrie';

/**
 * Größe und Versatz sind so gewählt, dass ganze Sterne auf der Unterkante von 400 Einheiten stehen; `sonne`: Reihe des
 * Hauptsterns, der als Sonne leuchtet.
 */
const WAENDE = {
  islam: { art: 'feld36', breite: 275.28, winkel: 63, versatz: 115, sonne: 115 },
  bildung: { art: 'zwoelf34', breite: 200, winkel: 67.5, versatz: 100, sonne: 100 },
  organisationen: { art: 'acht', breite: 400 / 3, winkel: 67.5, versatz: 200 / 3, sonne: 200 },
} satisfies Record<string, { art: OrnamentArt; breite: number; winkel: number; versatz: number; sonne: number }>;
export type Wand = keyof typeof WAENDE;
/** Reihenfolge der Bereiche wie im Kopf */
export const WAENDE_ALLE = ['moschee', 'islam', 'organisationen', 'bildung'] as const;

export type Wandzeichnung = {
  /** Breite der wiederholbaren Kachel */
  breite: number;
  hoehe: number;
  /** Je Farbvariable ein Pfad */
  farben: [farbe: string, d: string][];
  linien: string;
  /** Felder, die über die Unterkante ragen: Sie gehören der folgenden Fläche */
  rand: string;
  haupt: string;
  sonne: number;
};

export const mittelpunkt = (p: readonly Punkt[]): Punkt => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
];

/** Stern und Kreuz (wie `Himmel`): eine Reihe je 100 Einheiten, die Kreuze füllen den Rest. */
function sternUndKreuz(reihen: readonly number[]): Wandzeichnung {
  const um = (r: number, dreh: number, x: number, y: number) =>
    stern(8, r, r * 0.7654, dreh).replace(/^M(-?[\d.]+) ?(-?[\d.]+)/, (_, a, b) => `M${+a + x} ${+b + y}`);
  const farben: [string, string][] = [];
  let linien = '';
  reihen.forEach((r, i) => {
    const mitte = um(50, -90, 50, i * 100 + 50);
    const kern = um(28, -67.5, 50, i * 100 + 50);
    farben.unshift([`var(--kreuz-${r})`, `M0 ${i * 100 - 50}h100v${i === reihen.length - 1 ? 151 : 101}H0z`]);
    farben.push([`var(--reihe-${r})`, mitte], [`var(--kern-${r})`, kern]);
    linien += mitte + kern;
  });
  return { breite: 100, hoehe: reihen.length * 100, farben, linien, rand: '', haupt: stern(8, 50, 38.27), sonne: 50 };
}

/** Eine Kachel der Wand über alle Reihen; mit `kante` bleiben die Felder an der Unterkante für die folgende Fläche frei. */
export function wandZeichnung(wand: Wand | 'moschee', reihen: readonly number[] = [1, 3, 5, 7], kante = false): Wandzeichnung {
  if (wand === 'moschee') return sternUndKreuz(reihen);
  const w = WAENDE[wand];
  const hoehe = reihen.length * 100;
  const k = kachelFelder(w.art, w.breite, w.winkel);
  const nach = new Map<string, string>();
  const dazu = (farbe: string, d: string) => nach.set(farbe, (nach.get(farbe) ?? '') + d);
  let rand = '';
  let linien = '';
  for (const f of k.felder)
    for (let j = -1; j * k.hoehe < hoehe + k.hoehe; j++)
      for (const i of [-1, 0, 1]) {
        const p = f.p.map(([x, y]): Punkt => [x + i * k.breite, y + j * k.hoehe + w.versatz]);
        const xs = p.map((q) => q[0]);
        const ys = p.map((q) => q[1]);
        // Nur Felder, die in die Kachel ragen
        if (Math.max(...xs) < 0.1 || Math.min(...xs) > k.breite - 0.1 || Math.max(...ys) < 0.1 || Math.min(...ys) > hoehe - 0.1) continue;
        const mitte = mittelpunkt(p);
        const d = pfad(p);
        linien += d;
        if (kante && Math.max(...ys) > hoehe + 1) {
          rand += d;
          continue;
        }
        const r = reihen[Math.min(reihen.length - 1, Math.max(0, Math.floor(mitte[1] / 100)))];
        dazu(f.haupt ? `var(--reihe-${r})` : f.stern ? `var(--kern-${r})` : `var(--kreuz-${r})`, d);
        if (!f.haupt) continue;
        const kern = pfad(p.map((q): Punkt => [mitte[0] + (q[0] - mitte[0]) * 0.52, mitte[1] + (q[1] - mitte[1]) * 0.52]));
        dazu(`var(--kern-${r})`, kern);
        linien += kern;
      }
  const haupt = k.felder.find((f) => f.haupt && Math.hypot(...mittelpunkt(f.p)) < 1)?.p ?? [];
  return { breite: k.breite, hoehe, farben: [...nach], linien, rand, haupt: pfad(haupt), sonne: w.sonne };
}
