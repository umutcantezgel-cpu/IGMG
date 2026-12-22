/**
 * Geometrie-Kern der Ornamente (ADR 0055): seldschukisch-osmanische Sternmuster aus „Polygonen in Berührung“
 * (Hankin-Verfahren). Eine Vorlage ist eine lückenlose Pflasterung; in der Mitte jeder Kante gehen zwei Strahlen unter dem
 * Kontaktwinkel in beide Nachbarn, je zwei treffen sich und enden. Weil alle denselben Winkel nehmen, laufen die Linien
 * über jede Kante gerade weiter. Rechnung nur auf dem Server bzw. beim Bau; im Browser kommt ein SVG-Pfad an.
 */
export type Punkt = readonly [number, number];
export type Vieleck = { art: string; p: Punkt[] };
export type Vorlage = { w: number; h: number; polys: Vieleck[] };

const GRAD = Math.PI / 180;
const EPS = 1e-6;
const plus = (a: Punkt, b: Punkt): Punkt => [a[0] + b[0], a[1] + b[1]];
const minus = (a: Punkt, b: Punkt): Punkt => [a[0] - b[0], a[1] - b[1]];
const mal = (a: Punkt, s: number): Punkt => [a[0] * s, a[1] * s];
const kreuz = (a: Punkt, b: Punkt) => a[0] * b[1] - a[1] * b[0];
const laenge = (a: Punkt) => Math.hypot(a[0], a[1]);
const drehe = (a: Punkt, w: number): Punkt => [a[0] * Math.cos(w) - a[1] * Math.sin(w), a[0] * Math.sin(w) + a[1] * Math.cos(w)];

/** Regelmäßiges n-Eck mit Kantenlänge 1 um `m`; `dreh` = Richtung der ersten Kantenmitte in Grad. */
export function nEck(n: number, m: Punkt = [0, 0], dreh = 0): Punkt[] {
  const r = 1 / (2 * Math.sin(Math.PI / n));
  return Array.from({ length: n }, (_, i) => {
    const w = dreh * GRAD + ((2 * i - 1) * Math.PI) / n;
    return plus(m, [r * Math.cos(w), r * Math.sin(w)]);
  });
}

const W2 = Math.SQRT2;
const W3 = Math.sqrt(3);

/** Achteck und Quadrat (4.8.8): der seldschukische Achtstern. */
function vorlageAcht(): Vorlage {
  const a = 1 + W2;
  return {
    w: a,
    h: a,
    polys: [
      { art: 'gross', p: nEck(8) },
      { art: 'klein', p: nEck(4, [a / 2, a / 2], 45) },
    ],
  };
}
/** Zwölfeck, Sechseck, Quadrat (4.6.12): die reiche Rosette osmanischer Türen (Kündekâri). */
function vorlageZwoelf(): Vorlage {
  const w = 3 + W3;
  const h = w * W3;
  const zwei = (art: string, n: number, m: Punkt, dreh: number): Vieleck[] => [
    { art, p: nEck(n, m, dreh) },
    { art, p: nEck(n, plus(m, [w / 2, h / 2]), dreh) },
  ];
  return {
    w,
    h,
    polys: [
      ...zwei('gross', 12, [0, 0], 0),
      ...zwei('klein', 4, [w / 2, 0], 0),
      ...zwei('klein', 4, [w / 4, h / 4], 60),
      ...zwei('klein', 4, [(3 * w) / 4, h / 4], 120),
      ...zwei('mittel', 6, [w / 2, h / 6], 30),
      ...zwei('mittel', 6, [0, h / 3], 30),
    ],
  };
}
/** Zwölfeck und Dreieck (3.12.12): dichtes Zwölfsterngitter. */
function vorlageZwoelfDicht(): Vorlage {
  const w = 2 + W3;
  const h = w * W3;
  const zwei = (art: string, n: number, m: Punkt, dreh: number): Vieleck[] => [
    { art, p: nEck(n, m, dreh) },
    { art, p: nEck(n, plus(m, [w / 2, h / 2]), dreh) },
  ];
  return { w, h, polys: [...zwei('gross', 12, [0, 0], 0), ...zwei('klein', 3, [w / 2, h / 6], 90), ...zwei('klein', 3, [0, h / 3], 30)] };
}
/** Sechseck und Dreieck (3.6.3.6): Sechsstern der frühen Fayencen. */
function vorlageSechs(): Vorlage {
  const w = 2;
  const h = 2 * W3;
  const zwei = (art: string, n: number, m: Punkt, dreh: number): Vieleck[] => [
    { art, p: nEck(n, m, dreh) },
    { art, p: nEck(n, plus(m, [w / 2, h / 2]), dreh) },
  ];
  return { w, h, polys: [...zwei('gross', 6, [0, 0], 30), ...zwei('klein', 3, [w / 2, h / 6], 90), ...zwei('klein', 3, [0, h / 3], 30)] };
}
/** Nur Quadrate (4.4.4.4): schlichtes Achtstern-Netz. */
function vorlageVier(): Vorlage {
  return { w: 1, h: 1, polys: [{ art: 'gross', p: nEck(4, [0.5, 0.5]) }] };
}

export const VORLAGEN = {
  acht: vorlageAcht(),
  zwoelf: vorlageZwoelf(),
  zwoelfDicht: vorlageZwoelfDicht(),
  sechs: vorlageSechs(),
  vier: vorlageVier(),
} satisfies Record<string, Vorlage>;
export type OrnamentArt = keyof typeof VORLAGEN;
/**
 * Kontaktwinkel in Grad, bei denen die Muster klassisch wirken (schmal … weit). `acht` nie unter 58°: Darunter lesen sich
 * die Zwischenräume als Kreuze.
 */
export const WINKEL: Record<OrnamentArt, readonly [number, number, number]> = {
  acht: [60, 67.5, 72],
  zwoelf: [52, 60, 70],
  zwoelfDicht: [55, 63, 75],
  sechs: [40, 50, 60],
  vier: [58, 64, 70],
};

function drin(p: Punkt, poly: readonly Punkt[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Hankin für ein Vieleck: geschlossene Züge [Kantenmitte, Knick, Kantenmitte, …], zugleich Umriss des Sterns darin. */
export function hankin(poly: readonly Punkt[], theta: number): Punkt[][] {
  const n = poly.length;
  type Strahl = { i: number; ende: boolean; p: Punkt; d: Punkt };
  const strahlen: Strahl[] = poly.flatMap((a, i) => {
    const b = poly[(i + 1) % n];
    const v = minus(b, a);
    const r = mal(v, 1 / laenge(v));
    const m: Punkt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return [
      { i, ende: true, p: m, d: drehe(r, theta * GRAD) },
      { i, ende: false, p: m, d: drehe(mal(r, -1), -theta * GRAD) },
    ];
  });
  const paare: { a: number; b: number; k: number; p: Punkt }[] = [];
  strahlen.forEach((s, a) =>
    strahlen.slice(a + 1).forEach((t, o) => {
      if (s.i === t.i || s.ende === t.ende) return;
      const v = minus(t.p, s.p);
      const k = kreuz(s.d, t.d);
      if (Math.abs(k) < 1e-9) return;
      const u = kreuz(v, t.d) / k;
      const w = kreuz(v, s.d) / k;
      if (u < EPS || w < EPS) return;
      const p = plus(s.p, mal(s.d, u));
      if (drin(p, poly)) paare.push({ a, b: a + 1 + o, k: u + w, p });
    }),
  );
  paare.sort((x, y) => x.k - y.k || x.a - y.a);
  const partner = new Map<number, { zu: number; p: Punkt }>();
  for (const q of paare) {
    if (partner.has(q.a) || partner.has(q.b)) continue;
    partner.set(q.a, { zu: q.b, p: q.p });
    partner.set(q.b, { zu: q.a, p: q.p });
  }
  const offen = new Set(poly.map((_, i) => i));
  const zuege: Punkt[][] = [];
  while (offen.size) {
    const start = Math.min(...offen);
    const zug: Punkt[] = [];
    let i = start;
    do {
      offen.delete(i);
      const q = partner.get(2 * i);
      if (!q) break;
      zug.push(strahlen[2 * i].p, q.p);
      i = strahlen[q.zu].i;
    } while (i !== start && zug.length < 6 * n);
    if (zug.length > 2) zuege.push(zug);
  }
  return zuege;
}

const zahl = (x: number) => {
  const s = (Math.abs(x) < 0.05 ? 0 : x).toFixed(1).replace(/\.0$/, '');
  return s === '-0' ? '0' : s;
};
/** Knapper SVG-Pfad mit einer Nachkommastelle und relativen Schritten. */
export function pfad(punkte: readonly Punkt[], zu = true): string {
  let x = 0;
  let y = 0;
  let d = '';
  punkte.forEach((p, i) => {
    const px = Math.round(p[0] * 10) / 10;
    const py = Math.round(p[1] * 10) / 10;
    const a = zahl(i ? px - x : px);
    const b = zahl(i ? py - y : py);
    d += (i === 0 ? 'M' : i === 1 ? 'l' : a.startsWith('-') ? '' : ' ') + a + (b.startsWith('-') ? '' : ' ') + b;
    x = px;
    y = py;
  });
  return d + (zu ? 'z' : '');
}

export type Kachel = { breite: number; hoehe: number; sterne: Record<string, string>; linien: string };

/** Eine wiederholbare Kachel in Bildpunkten: Sternflächen je Vieleck-Art und alle Linien als ein Pfad. */
export function kachel(art: OrnamentArt, breite: number, winkel: number = WINKEL[art][1]): Kachel {
  const v: Vorlage = VORLAGEN[art];
  const s = breite / v.w;
  const sterne: Record<string, string> = {};
  for (const q of v.polys)
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1]) {
        const p = q.p.map((k): Punkt => [k[0] + dx * v.w, k[1] + dy * v.h]);
        const xs = p.map((k) => k[0]);
        const ys = p.map((k) => k[1]);
        if (Math.max(...xs) < EPS || Math.min(...xs) > v.w - EPS || Math.max(...ys) < EPS || Math.min(...ys) > v.h - EPS) continue;
        for (const z of hankin(p, winkel)) sterne[q.art] = (sterne[q.art] ?? '') + pfad(z.map((k) => mal(k, s)));
      }
  return { breite, hoehe: v.h * s, sterne, linien: Object.values(sterne).join('') };
}

/** Rosette: Sternvieleck {n/k} aus Sehnen um den Ursprung, Außenradius `r`. */
export function sternvieleck(n: number, k: number, r: number, dreh = -90): string {
  return Array.from({ length: n }, (_, i) => {
    const p = (j: number): Punkt => [r * Math.cos((dreh + (360 * j) / n) * GRAD), r * Math.sin((dreh + (360 * j) / n) * GRAD)];
    return pfad([p(i), p(i + k)], false);
  }).join('');
}
/** Gefüllter Stern mit n Zacken (Innenradius `innen`). */
export function stern(n: number, r: number, innen: number, dreh = -90): string {
  return pfad(
    Array.from({ length: 2 * n }, (_, i): Punkt => {
      const w = (dreh + (180 * i) / n) * GRAD;
      const l = i % 2 ? innen : r;
      return [l * Math.cos(w), l * Math.sin(w)];
    }),
  );
}

/** Fester Zufall aus einer Kennung (FNV-1a, mulberry32): gleiche Kennung, gleiche Fliese – für immer. */
export function zufall(kennung: string): () => number {
  let h = 0x811c9dc5;
  for (const c of new TextEncoder().encode(kennung)) h = Math.imul(h ^ c, 0x01000193) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
