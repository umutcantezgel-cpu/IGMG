/**
 * Geometrie-Kern: Muster aus „Polygonen in Berührung“ (Hankin-Verfahren), ohne Abhängigkeiten.
 *
 * Grundsatz: Eine Vorlage ist eine lückenlose Pflasterung (Zelle w × h, periodisch). In der Mitte jeder Kante gehen zwei
 * Strahlen unter dem Kontaktwinkel θ (gegen die Kante gemessen) in jedes angrenzende Vieleck. Je zwei Strahlen treffen sich
 * und enden dort. Weil beide Nachbarn denselben Winkel nehmen, laufen die Linien über jede Kante gerade weiter.
 *
 * Alles hier läuft beim Bau (Server-Komponente); im Browser kommt nur ein SVG-Pfad an.
 */
export const GRAD = Math.PI / 180;
const EPS = 1e-6;

export const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mal = (a, s) => [a[0] * s, a[1] * s];
export const kreuz = (a, b) => a[0] * b[1] - a[1] * b[0];
export const punktprodukt = (a, b) => a[0] * b[0] + a[1] * b[1];
export const laenge = (a) => Math.hypot(a[0], a[1]);
export const mitte = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const drehe = (a, w) => [a[0] * Math.cos(w) - a[1] * Math.sin(w), a[0] * Math.sin(w) + a[1] * Math.cos(w)];
export const polar = (r, w) => [r * Math.cos(w), r * Math.sin(w)];

export function flaeche(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) s += kreuz(p[i], p[(i + 1) % p.length]);
  return s / 2;
}
export function schwerpunkt(p) {
  let x = 0,
    y = 0;
  for (const q of p) {
    x += q[0];
    y += q[1];
  }
  return [x / p.length, y / p.length];
}

/** Regelmäßiges n-Eck mit Kantenlänge `kante` um `m`; `dreh` = Winkel der ersten Kantenmitte (0 = Kante rechts, senkrecht). */
export function nEck(n, kante = 1, m = [0, 0], dreh = 0) {
  const R = kante / (2 * Math.sin(Math.PI / n));
  return Array.from({ length: n }, (_, i) => plus(m, polar(R, dreh + ((2 * i - 1) * Math.PI) / n)));
}

/** Vieleck aus Kantenlänge 1 und Innenwinkeln (Grad), Start bei `p0` in Richtung `w0`; gegen den Uhrzeigersinn. */
export function ausWinkeln(winkel, p0 = [0, 0], w0 = 0) {
  const p = [p0];
  let w = w0,
    q = p0;
  for (let i = 0; i < winkel.length - 1; i++) {
    q = plus(q, polar(1, w));
    p.push(q);
    w += Math.PI - winkel[(i + 1) % winkel.length] * GRAD;
  }
  return p;
}

/**
 * Hankin für ein Vieleck: liefert geschlossene Züge. Jeder Zug ist die Folge
 * [Kantenmitte, Knick, Kantenmitte, Knick, …] und zugleich Umriss einer Innenform (Stern, Drachen, Schild).
 * Paarung: zuerst die zwei Strahlen an derselben Ecke; was übrig bleibt (einspringende Ecken der „Schleife“), nach Gesamtlänge,
 * kürzestes zuerst. Kreuzen sich die Züge dabei selbst (langes Sechseck über 62°), zählt allein die Gesamtlänge: Die Strahlen
 * gegenüberliegender Kanten treffen sich dann vorher und das Vieleck zerfällt in mehrere einfache Formen.
 * @returns {Array<Array<{p:[number,number], art:'mitte'|'knick', kante?:number, ueber?:boolean}>>}
 */
export function hankin(poly, theta, beruehrung) {
  const a = hankinPaarung(poly, theta, beruehrung, true);
  if (a && (poly.length > 6 || !kreuztSich(a))) return a;
  const b = hankinPaarung(poly, theta, beruehrung, false);
  if (b && !kreuztSich(b)) return b;
  if (a ?? b) return a ?? b;
  throw new Error(
    `Hankin: θ = ${typeof theta === 'number' ? (theta / GRAD).toFixed(1) : 'f'}° passt nicht zu einem ${poly.length}-Eck (Untergrenze: 90° − halber kleinster Innenwinkel)`,
  );
}
function kreuztSich(zuege) {
  const seg = zuege.flatMap((z) => z.map((k, i) => [k.p, z[(i + 1) % z.length].p]));
  for (let i = 0; i < seg.length; i++)
    for (let j = i + 1; j < seg.length; j++) {
      const [a, b] = seg[i],
        [c, d] = seg[j],
        r = minus(b, a),
        s = minus(d, c),
        k = kreuz(r, s);
      if (Math.abs(k) < 1e-9) continue;
      const q = minus(c, a),
        t = kreuz(q, s) / k,
        u = kreuz(q, r) / k;
      if (t > 1e-3 && t < 1 - 1e-3 && u > 1e-3 && u < 1 - 1e-3) return true;
    }
  return false;
}
function hankinPaarung(poly, theta, beruehrung, eckenZuerst) {
  const n = poly.length;
  const strahlen = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i],
      b = poly[(i + 1) % n];
    const r = mal(minus(b, a), 1 / laenge(minus(b, a)));
    const m = beruehrung ? beruehrung(a, b) : mitte(a, b);
    const t = typeof theta === 'function' ? theta(m) : theta; // θ darf vom Ort abhängen (Musterverlauf)
    strahlen.push({ i, zu: 'ende', p: m, d: drehe(r, t) });
    strahlen.push({ i, zu: 'anfang', p: m, d: drehe(mal(r, -1), -t) });
  }
  const paare = [];
  for (let a = 0; a < strahlen.length; a++)
    for (let b = a + 1; b < strahlen.length; b++) {
      const s = strahlen[a],
        t = strahlen[b];
      if (s.i === t.i || s.zu === t.zu) continue;
      const v = minus(t.p, s.p),
        k = kreuz(s.d, t.d);
      if (Math.abs(k) < 1e-4) {
        // gleiche Gerade, aufeinander zu: gerade Verbindung, Knick in der Mitte
        if (Math.abs(kreuz(v, s.d)) < 1e-4 && punktprodukt(v, s.d) > 0 && punktprodukt(v, t.d) < 0)
          paare.push({ a, b, k: laenge(v), p: mitte(s.p, t.p) });
        continue;
      }
      const u = kreuz(v, t.d) / k,
        w = kreuz(v, s.d) / k;
      if (u < EPS || w < EPS) continue;
      const p = plus(s.p, mal(s.d, u));
      if (!drin(p, poly)) continue;
      paare.push({ a, b, k: u + w, p });
    }
  // Vorrang: die beiden Strahlen an derselben Ecke (Kante i zum Ende, Kante i+1 zum Anfang); dann der kürzeste Weg
  const ecke = (q) => {
    if (!eckenZuerst) return 0;
    const s = strahlen[q.a],
      t = strahlen[q.b];
    return (s.zu === 'ende' ? (s.i + 1) % n === t.i : (t.i + 1) % n === s.i) ? 0 : 1;
  };
  paare.sort((x, y) => ecke(x) - ecke(y) || x.k - y.k || x.a - y.a);
  const partner = new Map();
  for (const q of paare) {
    if (partner.has(q.a) || partner.has(q.b)) continue;
    partner.set(q.a, { zu: q.b, p: q.p });
    partner.set(q.b, { zu: q.a, p: q.p });
  }
  if (partner.size !== strahlen.length) return null;
  const offen = new Set(Array.from({ length: n }, (_, i) => i));
  const zuege = [];
  while (offen.size) {
    const start = Math.min(...offen);
    const zug = [];
    let i = start;
    do {
      offen.delete(i);
      const s = 2 * i; // Strahl „ende“ der Kante i
      zug.push({ p: strahlen[s].p, art: 'mitte', kante: i });
      const q = partner.get(s);
      zug.push({ p: q.p, art: 'knick' });
      i = strahlen[q.zu].i; // kommt als Strahl „anfang“ der Kante an
    } while (i !== start && zug.length < 6 * n);
    zuege.push(zug);
  }
  return zuege;
}

/** Punkt im Vieleck (Rand zählt nicht streng). */
export function drin(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Alle Wiederholungen der Vorlage, die das Fenster [x0,x1]×[y0,y1] berühren. */
export function fenster(vorlage, x0, y0, x1, y1) {
  const { w, h, polys } = vorlage;
  const aus = [];
  for (const q of polys) {
    const xs = q.p.map((p) => p[0]),
      ys = q.p.map((p) => p[1]);
    const ax = Math.min(...xs),
      bx = Math.max(...xs),
      ay = Math.min(...ys),
      by = Math.max(...ys);
    for (let i = Math.ceil((x0 - bx) / w - EPS); i * w + ax < x1 + EPS; i++)
      for (let j = Math.ceil((y0 - by) / h - EPS); j * h + ay < y1 + EPS; j++)
        aus.push({ art: q.art, p: q.p.map((p) => [p[0] + i * w, p[1] + j * h]), theta: q.theta });
  }
  return aus;
}

/** Winkelangabe in Grad (Zahl oder Funktion des Ortes) → Bogenmaß. */
const bogen = (t) => (typeof t === 'function' ? (p) => t(p) * GRAD : t * GRAD);

const zahl = (x, st) => {
  const s = (Math.abs(x) < 0.5 * 10 ** -st ? 0 : x).toFixed(st);
  return st ? s.replace(/\.?0+$/, '') : s;
};
/** Knapper Pfad: relative Koordinaten, eine Nachkommastelle (Fehler < 0,05 px, ohne Aufsummieren). */
export function pfad(punkte, zu = true, st = 1) {
  let x = 0,
    y = 0,
    d = '';
  punkte.forEach((p, i) => {
    const px = +p[0].toFixed(st),
      py = +p[1].toFixed(st);
    const a = i ? zahl(px - x, st) : zahl(px, st),
      b = i ? zahl(py - y, st) : zahl(py, st);
    d += (i ? (i === 1 ? 'l' : a[0] === '-' ? '' : ' ') : 'M') + a + (b[0] === '-' ? '' : ' ') + b;
    x = px;
    y = py;
  });
  return d + (zu ? 'z' : '');
}

/** Züge einer Vorlage in Bildpunkten: je Vieleck-Art gesammelt. */
export function zuege(vorlage, { theta, massstab = 1, x0 = 0, y0 = 0, x1 = vorlage.w, y1 = vorlage.h } = {}) {
  const aus = [];
  for (const q of fenster(vorlage, x0, y0, x1, y1))
    for (const z of hankin(q.p, bogen(q.theta ?? theta), vorlage.beruehrung))
      aus.push({ art: q.art, z: z.map((k) => ({ ...k, p: [(k.p[0] - x0) * massstab, (k.p[1] - y0) * massstab] })) });
  return aus;
}

/** Ein Pfad je Vieleck-Art – derselbe Pfad taugt als Füllung (Sterne) und als Kontur (alle Linien des Musters). */
export function sternpfade(vorlage, opt) {
  const nach = new Map();
  for (const { art, z } of zuege(vorlage, opt))
    nach.set(
      art,
      (nach.get(art) ?? '') +
        pfad(
          z.map((k) => k.p),
          true,
          opt?.stellen ?? 1,
        ),
    );
  return Object.fromEntries(nach);
}

/**
 * Flechtwerk: jede Linie läuft abwechselnd über und unter die nächste. Am Kantenmittelpunkt ist der Strahl, der (von innen
 * gesehen) zum Kantenende läuft, oben; der andere endet um `luecke` vorher. Weil die Regel von beiden Nachbarn aus dasselbe
 * sagt, stimmt der Wechsel überall ohne Buchführung.
 */
export function flechtpfad(vorlage, opt) {
  const { band = 4, stellen = 1 } = opt;
  let d = '';
  for (const { z } of zuege(vorlage, opt)) {
    for (let i = 0; i < z.length; i += 2) {
      const a = z[i].p,
        g = z[i + 1].p,
        b = z[(i + 2) % z.length].p;
      // a → g liegt oben (0,4 px über die Mitte hinaus, damit keine Naht bleibt); g → b taucht unter
      const da = mal(minus(g, a), 1 / laenge(minus(g, a))),
        db = mal(minus(b, g), 1 / laenge(minus(b, g)));
      const w =
          2 *
          GRAD *
          (typeof opt.theta === 'function'
            ? opt.theta([b[0] / (opt.massstab ?? 1) + (opt.x0 ?? 0), b[1] / (opt.massstab ?? 1) + (opt.y0 ?? 0)])
            : opt.theta),
        l = Math.min(band / 2 / Math.abs(Math.sin(w)), laenge(minus(b, g)) * 0.9);
      d += pfad([plus(a, mal(da, -0.4)), g, minus(b, mal(db, l))], false, stellen);
    }
  }
  return d;
}

/** Alle Flächen (Sterne und Zwischenformen) eines Fensters: ebener Graph, Flächen durch Umlaufen. */
export function flaechen(vorlage, opt) {
  const { w, h } = vorlage,
    s = opt.massstab ?? 1;
  const [x0, y0, x1, y1] = [opt.x0 ?? 0, opt.y0 ?? 0, opt.x1 ?? w, opt.y1 ?? h];
  const rand = opt.rand ?? 2.2;
  const kn = new Map(),
    pkt = [],
    nb = [];
  const id = (p) => {
    const kx = Math.round(p[0] * 1e4),
      ky = Math.round(p[1] * 1e4);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const v = kn.get(`${kx + i},${ky + j}`);
        if (v !== undefined) return v;
      }
    kn.set(`${kx},${ky}`, pkt.length);
    pkt.push(p);
    nb.push(new Set());
    return pkt.length - 1;
  };
  for (const q of fenster(vorlage, x0 - rand, y0 - rand, x1 + rand, y1 + rand))
    for (const z of hankin(q.p, bogen(q.theta ?? opt.theta), vorlage.beruehrung))
      for (let i = 0; i < z.length; i++) {
        const a = id(z[i].p),
          b = id(z[(i + 1) % z.length].p);
        if (a !== b) {
          nb[a].add(b);
          nb[b].add(a);
        }
      }
  const ord = nb.map((m, i) =>
    [...m].sort((a, b) => {
      const p = minus(pkt[a], pkt[i]),
        q = minus(pkt[b], pkt[i]);
      return Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]);
    }),
  );
  const war = new Set(),
    aus = [];
  for (let a = 0; a < pkt.length; a++)
    for (const b0 of ord[a]) {
      if (war.has(a + '>' + b0)) continue;
      let u = a,
        v = b0;
      const p = [];
      while (!war.has(u + '>' + v)) {
        war.add(u + '>' + v);
        p.push(pkt[u]);
        const o = ord[v];
        const n = o[(o.indexOf(u) + o.length - 1) % o.length]; // nächste im Uhrzeigersinn = Fläche links
        u = v;
        v = n;
      }
      const A = flaeche(p);
      if (A <= 1e-6) continue;
      aus.push(p);
    }
  return aus
    .filter((p) => p.some((q) => q[0] > x0 - EPS && q[0] < x1 + EPS && q[1] > y0 - EPS && q[1] < y1 + EPS))
    .map((p) => gerade(p).map((q) => [(q[0] - x0) * s, (q[1] - y0) * s]));
}
/** Entfernt Punkte auf gerader Strecke. */
export function gerade(p) {
  return p.filter((q, i) => {
    const a = p[(i + p.length - 1) % p.length],
      b = p[(i + 1) % p.length];
    return Math.abs(kreuz(minus(q, a), minus(b, q))) > 1e-5 * laenge(minus(q, a)) * laenge(minus(b, q)) + 1e-12;
  });
}

/** Vieleck um `d` nach innen versetzt (Gehrung). Für kleine `d` gegenüber den Kanten. */
export function einziehen(p, d) {
  const n = p.length;
  return p.map((q, i) => {
    const a = p[(i + n - 1) % n],
      b = p[(i + 1) % n];
    const e = minus(q, a),
      f = minus(b, q);
    const u = mal(e, 1 / laenge(e)),
      v = mal(f, 1 / laenge(f));
    const n1 = [-u[1], u[0]],
      n2 = [-v[1], v[0]];
    const k = 1 + punktprodukt(n1, n2);
    return plus(q, mal(plus(n1, n2), d / Math.max(k, 0.15)));
  });
}

/** Fester Zufall aus einer Kennung (FNV-1a + mulberry32): gleiche Kennung, gleiche Fliese – für immer. */
export function zufall(kennung) {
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
