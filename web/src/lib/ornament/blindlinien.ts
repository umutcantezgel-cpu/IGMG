import { hankin, type OrnamentArt, pfad, type Punkt, VORLAGEN } from './geometrie';

/**
 * Hilfslinien unter einem Sternmuster (Vorbild: mit dem Metallstift gezogene Linien der Topkapı-Rolle): dieselbe Rechnung
 * wie `kachel()`, nur Zwischenschritte – Netz der Vielecke, Kreise der regelmäßigen, Kantenmitten und der Anfang der Strahlen.
 */
export type Blindlinien = {
  breite: number;
  hoehe: number;
  /** Kanten des Netzes, jede einmal */
  netz: string;
  /** Umkreis und Kreis durch die Kantenmitten, nur bei regelmäßigen Vielecken ab acht Ecken */
  kreise: { x: number; y: number; r: number }[];
  /** Kantenmitten als Punkte (runde Strichenden) */
  mitten: string;
  /** Anfang der zwei Strahlen je Kantenmitte und Seite */
  strahlen: string;
};

const EPS = 1e-6;
const rund = (x: number) => Math.round(x * 10) / 10;

export function blindlinien(art: OrnamentArt, breite: number, winkel: number): Blindlinien {
  const v = VORLAGEN[art];
  const s = breite / v.w;
  const kanten = new Map<string, readonly [Punkt, Punkt]>();
  const mitten = new Set<string>();
  const kreise = new Map<string, { x: number; y: number; r: number }>();
  let strahlen = '';
  for (const q of v.polys)
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1]) {
        const p = q.p.map((k): Punkt => [(k[0] + dx * v.w) * s, (k[1] + dy * v.h) * s]);
        const xs = p.map((k) => k[0]);
        const ys = p.map((k) => k[1]);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        if (x1 < -EPS || x0 > v.w * s + EPS || y1 < -EPS || y0 > v.h * s + EPS) continue;
        p.forEach((a, i) => {
          const b = p[(i + 1) % p.length];
          const m = `${rund((a[0] + b[0]) / 2)} ${rund((a[1] + b[1]) / 2)}`;
          if (!kanten.has(m)) kanten.set(m, [a, b]);
          mitten.add(m);
        });
        const m: Punkt = [xs.reduce((a, b) => a + b, 0) / p.length, ys.reduce((a, b) => a + b, 0) / p.length];
        const radien = p.map((k) => Math.hypot(k[0] - m[0], k[1] - m[1]));
        if (p.length >= 8 && Math.max(...radien) - Math.min(...radien) < 0.01 * s)
          for (const r of [radien[0], radien[0] * Math.cos(Math.PI / p.length)])
            kreise.set(`${rund(m[0])} ${rund(m[1])} ${rund(r)}`, { x: rund(m[0]), y: rund(m[1]), r: rund(r) });
        for (const z of hankin(p, winkel))
          for (let i = 0; i < z.length; i += 2)
            for (const g of [z[i + 1], z[(i + z.length - 1) % z.length]])
              strahlen += pfad([z[i], [z[i][0] + (g[0] - z[i][0]) * 0.55, z[i][1] + (g[1] - z[i][1]) * 0.55]], false);
      }
  return {
    breite: v.w * s,
    hoehe: v.h * s,
    netz: [...kanten.values()].map((k) => pfad(k, false)).join(''),
    kreise: [...kreise.values()],
    mitten: [...mitten].map((m) => `M${m}h0`).join(''),
    strahlen,
  };
}
