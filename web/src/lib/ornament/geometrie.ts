/**
 * Geometrie-Kern der Ornamente (ADR 0055): seldschukisch-osmanische Sternmuster aus „Polygonen in Berührung“
 * (Hankin-Verfahren). Eine Vorlage ist eine lückenlose Pflasterung; in der Mitte jeder Kante gehen zwei Strahlen unter dem
 * Kontaktwinkel in beide Nachbarn, je zwei treffen sich und enden. Weil alle denselben Winkel nehmen, laufen die Linien
 * über jede Kante gerade weiter. Rechnung nur auf dem Server bzw. beim Bau; im Browser kommt ein SVG-Pfad an.
 * Die Vorlagen mit Zehn- und Zwölfeck (`vorlagen.json`: osmanische Türflügel und seldschukische Felder) hat ein eigener
 * Pflasterer berechnet; sie sind eingefroren, Kantenlänge 1. Kein Sechsstern als Blickpunkt (ADR 0055).
 */
import { pfad, type Punkt } from './stern';
import eingefroren from './vorlagen.json';

export { pfad, type Punkt, stern, zufall } from './stern';
export type Vieleck = { art: string; p: Punkt[] };
/** `winkel`: Kontaktwinkel in Grad, bei denen die Vorlage klassisch wirkt (schmal … weit); `zacken` des Hauptsterns um (0,0) */
export type Vorlage = { w: number; h: number; polys: Vieleck[]; winkel: readonly number[]; zacken: number };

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

/**
 * Achteck und Quadrat (4.8.8): der seldschukische Achtstern. Nie unter 58°: Darunter lesen sich die Zwischenräume als
 * Kreuze.
 */
function vorlageAcht(): Vorlage {
  const a = 1 + W2;
  return {
    w: a,
    h: a,
    winkel: [60, 67.5, 72],
    zacken: 8,
    polys: [
      { art: 'achteck', p: nEck(8) },
      { art: 'quadrat', p: nEck(4, [a / 2, a / 2], 45) },
    ],
  };
}
/** Zwölfeck, Sechseck, Quadrat (4.6.12): die reiche Rosette osmanischer Türen. Nur als feine Linie (Gitter). */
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
    winkel: [52, 60, 70],
    zacken: 12,
    polys: [
      ...zwei('zwoelfeck', 12, [0, 0], 0),
      ...zwei('quadrat', 4, [w / 2, 0], 0),
      ...zwei('quadrat', 4, [w / 4, h / 4], 60),
      ...zwei('quadrat', 4, [(3 * w) / 4, h / 4], 120),
      ...zwei('sechseck', 6, [w / 2, h / 6], 30),
      ...zwei('sechseck', 6, [0, h / 3], 30),
    ],
  };
}
/** Nur Quadrate (4.4.4.4): schlichtes Achtstern-Netz. */
function vorlageVier(): Vorlage {
  return { w: 1, h: 1, winkel: [58, 64, 70], zacken: 4, polys: [{ art: 'quadrat', p: nEck(4, [0.5, 0.5]) }] };
}

type Eingefroren = keyof typeof eingefroren;
const FEST = Object.fromEntries(
  (Object.keys(eingefroren) as Eingefroren[]).map((name) => [
    name,
    { ...(eingefroren[name] as unknown as Omit<Vorlage, 'zacken'>), zacken: name.startsWith('zwoelf') ? 12 : 10 },
  ]),
) as Record<Eingefroren, Vorlage>;

export const VORLAGEN = { acht: vorlageAcht(), zwoelf: vorlageZwoelf(), vier: vorlageVier(), ...FEST };
export type OrnamentArt = keyof typeof VORLAGEN;

function drin(p: Punkt, poly: readonly Punkt[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function kreuztSich(zuege: readonly Punkt[][]): boolean {
  const seg = zuege.flatMap((z) => z.map((p, i) => [p, z[(i + 1) % z.length]] as const));
  return seg.some(([a, b], i) =>
    seg.slice(i + 1).some(([c, d]) => {
      const r = minus(b, a);
      const s = minus(d, c);
      const k = kreuz(r, s);
      if (Math.abs(k) < 1e-9) return false;
      const t = kreuz(minus(c, a), s) / k;
      const u = kreuz(minus(c, a), r) / k;
      return t > 1e-3 && t < 1 - 1e-3 && u > 1e-3 && u < 1 - 1e-3;
    }),
  );
}

/**
 * Hankin für ein Vieleck: geschlossene Züge [Kantenmitte, Knick, Kantenmitte, …], zugleich Umriss des Sterns darin. Erst
 * paaren sich die Strahlen an derselben Ecke, dann nach Gesamtlänge; kreuzen sich die Züge dabei, zählt allein die Länge.
 */
export function hankin(poly: readonly Punkt[], theta: number): Punkt[][] {
  const a = paarung(poly, theta, true);
  if (a && (poly.length > 6 || !kreuztSich(a))) return a;
  return paarung(poly, theta, false) ?? a ?? [];
}

function paarung(poly: readonly Punkt[], theta: number, eckenZuerst: boolean): Punkt[][] | null {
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
  const paare: { a: number; b: number; ecke: number; k: number; p: Punkt }[] = [];
  strahlen.forEach((s, a) =>
    strahlen.slice(a + 1).forEach((t, o) => {
      if (s.i === t.i || s.ende === t.ende) return;
      const v = minus(t.p, s.p);
      const k = kreuz(s.d, t.d);
      const nachbar = s.ende ? (s.i + 1) % n === t.i : (t.i + 1) % n === s.i;
      const ecke = eckenZuerst && nachbar ? 0 : 1;
      if (Math.abs(k) < 1e-4) {
        // gleiche Gerade, aufeinander zu: gerade Verbindung, Knick in der Mitte
        const punkt = (x: Punkt, y: Punkt) => x[0] * y[0] + x[1] * y[1];
        if (Math.abs(kreuz(v, s.d)) < 1e-4 && punkt(v, s.d) > 0 && punkt(v, t.d) < 0)
          paare.push({ a, b: a + 1 + o, ecke, k: laenge(v), p: mal(plus(s.p, t.p), 0.5) });
        return;
      }
      const u = kreuz(v, t.d) / k;
      const w = kreuz(v, s.d) / k;
      if (u < EPS || w < EPS) return;
      const p = plus(s.p, mal(s.d, u));
      if (drin(p, poly)) paare.push({ a, b: a + 1 + o, ecke, k: u + w, p });
    }),
  );
  paare.sort((x, y) => x.ecke - y.ecke || x.k - y.k || x.a - y.a);
  const partner = new Map<number, { zu: number; p: Punkt }>();
  for (const q of paare) {
    if (partner.has(q.a) || partner.has(q.b)) continue;
    partner.set(q.a, { zu: q.b, p: q.p });
    partner.set(q.b, { zu: q.a, p: q.p });
  }
  if (partner.size !== strahlen.length) return null;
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

/** Alle Züge einer Kachel in Einheiten der Vorlage, je Vieleck-Art; `rand`: so weit über die Kachel hinaus. */
function zuege(v: Vorlage, winkel: number, rand = 0): { art: string; z: Punkt[] }[] {
  return v.polys.flatMap((q) =>
    [-1, 0, 1].flatMap((dx) =>
      [-1, 0, 1].flatMap((dy) => {
        const p = q.p.map((k): Punkt => [k[0] + dx * v.w, k[1] + dy * v.h]);
        const xs = p.map((k) => k[0]);
        const ys = p.map((k) => k[1]);
        if (
          Math.max(...xs) < EPS - rand ||
          Math.min(...xs) > v.w + rand - EPS ||
          Math.max(...ys) < EPS - rand ||
          Math.min(...ys) > v.h + rand - EPS
        )
          return [];
        return hankin(p, winkel).map((z) => ({ art: q.art, z }));
      }),
    ),
  );
}

export type Kachel = {
  breite: number;
  hoehe: number;
  /** Sternflächen je Vieleck-Art, Hauptstern zuerst */
  flaechen: string[];
  /** Alle Linien als ein Pfad */
  linien: string;
};

/** Ein Feld der fertigen Wand: Stern in einem Vieleck (`haupt`: der größten Art) oder Zwischenfeld */
export type Feld = { p: Punkt[]; stern: boolean; haupt: boolean };

/**
 * Alle Felder einer Kachel als geschlossene Vielecke. Die Züge zerlegen die Ebene; jede Halbkante gehört zu genau einem Feld,
 * man umläuft es, indem man an jedem Knoten die nächste Kante im Uhrzeigersinn nimmt.
 */
export function kachelFelder(art: OrnamentArt, breite: number, winkel?: number): { breite: number; hoehe: number; felder: Feld[] } {
  const v: Vorlage = VORLAGEN[art];
  const s = breite / v.w;
  const alle = zuege(v, winkel ?? v.winkel[Math.floor(v.winkel.length / 2)], 1.5);
  const groesste = v.polys.reduce((a, b) => (b.p.length > a.p.length ? b : a)).art;
  const name = (p: Punkt) => `${Math.round(p[0] * 2000)},${Math.round(p[1] * 2000)}`;
  const knoten = new Map<string, { p: Punkt; zu: Map<string, Punkt> }>();
  const verbinde = (a: Punkt, b: Punkt) => {
    const k = knoten.get(name(a)) ?? { p: a, zu: new Map<string, Punkt>() };
    k.zu.set(name(b), b);
    knoten.set(name(a), k);
  };
  const sterne = new Map<string, string>();
  for (const { art: a, z } of alle) {
    z.forEach((p, i) => {
      const q = z[(i + 1) % z.length];
      if (laenge(minus(p, q)) < 1e-4) return;
      verbinde(p, q);
      verbinde(q, p);
    });
    sterne.set(z.map(name).sort().join('|'), a);
  }
  const besucht = new Set<string>();
  const felder: Feld[] = [];
  for (const [von, k] of knoten)
    for (const nach of k.zu.keys()) {
      if (besucht.has(`${von}>${nach}`)) continue;
      const p: Punkt[] = [];
      const namen: string[] = [];
      let a = von;
      let b = nach;
      while (!besucht.has(`${a}>${b}`) && p.length < 200) {
        besucht.add(`${a}>${b}`);
        const ka = knoten.get(a)!;
        const kb = knoten.get(b)!;
        p.push(ka.p);
        namen.push(a);
        const ein = Math.atan2(ka.p[1] - kb.p[1], ka.p[0] - kb.p[0]);
        let bestes = '';
        let klein = Infinity;
        for (const [n, q] of kb.zu) {
          if (n === a && kb.zu.size > 1) continue;
          const w = (ein - Math.atan2(q[1] - kb.p[1], q[0] - kb.p[0]) + 4 * Math.PI) % (2 * Math.PI);
          if (w > 1e-6 && w < klein) [klein, bestes] = [w, n];
        }
        [a, b] = [b, bestes || a];
      }
      const flaeche = p.reduce((f, q, i) => f + kreuz(q, p[(i + 1) % p.length]), 0) / 2;
      // Der äußere Rand läuft andersherum und fällt weg
      if (flaeche <= 1e-4 || flaeche > v.w * v.h) continue;
      const mitte = mal(p.reduce(plus), 1 / p.length);
      if (mitte[0] < -EPS || mitte[0] >= v.w - EPS || mitte[1] < -EPS || mitte[1] >= v.h - EPS) continue;
      const a2 = sterne.get(namen.sort().join('|'));
      felder.push({ p: p.map((q) => mal(q, s)), stern: Boolean(a2), haupt: a2 === groesste });
    }
  return { breite: v.w * s, hoehe: v.h * s, felder };
}

/** Eine wiederholbare Kachel in Bildpunkten; ein Hauptstern liegt mit der Mitte auf (0,0). */
export function kachel(art: OrnamentArt, breite: number, winkel?: number): Kachel {
  const v: Vorlage = VORLAGEN[art];
  const s = breite / v.w;
  const nach = new Map<string, string>();
  for (const { art: a, z } of zuege(v, winkel ?? v.winkel[Math.floor(v.winkel.length / 2)]))
    nach.set(a, (nach.get(a) ?? '') + pfad(z.map((k) => mal(k, s))));
  const flaechen = [...nach.values()];
  return { breite: v.w * s, hoehe: v.h * s, flaechen, linien: flaechen.join('') };
}

/**
 * Flechtband (geçme): Jede Linie läuft abwechselnd über und unter die nächste. An der Kantenmitte liegt der eine Strahl oben,
 * der andere endet um die Bandbreite vorher; beide Nachbarn sagen dasselbe, darum stimmt der Wechsel überall.
 */
export function flechtband(art: OrnamentArt, breite: number, band: number): Kachel {
  const v: Vorlage = VORLAGEN[art];
  const s = breite / v.w;
  const winkel = Math.min(...v.winkel);
  let d = '';
  for (const { z } of zuege(v, winkel)) {
    const p = z.map((k) => mal(k, s));
    for (let i = 0; i < p.length; i += 2) {
      const [a, g, b] = [p[i], p[i + 1], p[(i + 2) % p.length]];
      const da = mal(minus(g, a), 1 / laenge(minus(g, a)));
      const db = mal(minus(b, g), 1 / laenge(minus(b, g)));
      const luecke = Math.min(band / 2 / Math.abs(Math.sin(2 * winkel * GRAD)), laenge(minus(b, g)) * 0.9);
      d += pfad([plus(a, mal(da, -0.4)), g, minus(b, mal(db, luecke))], false);
    }
  }
  return { breite: v.w * s, hoehe: v.h * s, flaechen: [], linien: d };
}

/** Rosette: Sternvieleck {n/k} aus Sehnen um den Ursprung, Außenradius `r`. */
export function sternvieleck(n: number, k: number, r: number, dreh = -90): string {
  return Array.from({ length: n }, (_, i) => {
    const p = (j: number): Punkt => [r * Math.cos((dreh + (360 * j) / n) * GRAD), r * Math.sin((dreh + (360 * j) / n) * GRAD)];
    return pfad([p(i), p(i + k)], false);
  }).join('');
}
