/**
 * Pflasterer: füllt eine periodische Zelle lückenlos mit gleichseitigen Kacheln, deren Winkel Vielfache von 360°/(N) bzw.
 * 180°/(N/2) sind (Girih-Satz für N = 10, Achteck-Satz für N = 8, Zwölfeck-Satz für N = 12). Rückwärtssuche; jede Kachel
 * wird zusammen mit ihren Spiegelbildern gesetzt (Zelle hat Spiegelachsen in x = 0, w/2 und y = 0, h/2).
 * Nur zum Erzeugen der Vorlagen gebraucht (Bauzeit); das Ergebnis liegt eingefroren in vorlagen.json.
 */
import { nEck, ausWinkeln, plus, minus, laenge, flaeche, schwerpunkt, drin, kreuz, mitte } from './kern.mjs';

export const SAETZE = {
  10: {
    zehneck: Array(10).fill(144),
    fuenfeck: Array(5).fill(108),
    sechseck: [72, 144, 144, 72, 144, 144],
    schleife: [72, 72, 216, 72, 72, 216],
    raute: [72, 108, 72, 108],
  },
  8: {
    achteck: Array(8).fill(135),
    quadrat: Array(4).fill(90),
    sechseck: [90, 135, 135, 90, 135, 135],
    raute: [45, 135, 45, 135],
    schild: [90, 90, 225, 90, 90, 225].map((x) => x),
  },
  12: {
    zwoelfeck: Array(12).fill(150),
    sechseck: Array(6).fill(120),
    quadrat: Array(4).fill(90),
    dreieck: Array(3).fill(60),
    schild: [90, 150, 90, 150, 90, 150],
    raute: [60, 120, 60, 120],
  },
};
const E = 1e-5;
const mod = (x, m) => ((x % m) + m) % m;

function schneidenEcht(a, b, c, d) {
  const r = minus(b, a),
    s = minus(d, c),
    k = kreuz(r, s);
  if (Math.abs(k) < 1e-9) return false;
  const v = minus(c, a),
    t = kreuz(v, s) / k,
    u = kreuz(v, r) / k;
  return t > 1e-4 && t < 1 - 1e-4 && u > 1e-4 && u < 1 - 1e-4;
}
function proben(p) {
  // innere Punkte: knapp neben jeder Kantenmitte, neben jeder Ecke und der Schwerpunkt
  const aus = [],
    n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[i],
      b = p[(i + 1) % n],
      m = mitte(a, b),
      r = minus(b, a);
    aus.push([m[0] - r[1] * 0.05, m[1] + r[0] * 0.05]);
  }
  const s = schwerpunkt(p);
  if (drin(s, p)) aus.push(s);
  return aus;
}
function ueberlappt(A, B) {
  const [ca, cb] = [A.s, B.s];
  if (laenge(minus(ca, cb)) > A.r + B.r - 1e-6) return false;
  for (const q of A.i) if (drin(q, B.p)) return true;
  for (const q of B.i) if (drin(q, A.p)) return true;
  for (let i = 0; i < A.p.length; i++)
    for (let j = 0; j < B.p.length; j++)
      if (schneidenEcht(A.p[i], A.p[(i + 1) % A.p.length], B.p[j], B.p[(j + 1) % B.p.length])) return true;
  return false;
}
const huelle = (art, p) => {
  const s = schwerpunkt(p);
  return { art, p, s, r: Math.max(...p.map((q) => laenge(minus(q, s)))), i: proben(p) };
};

/** @param {{N:number,w:number,h:number,start:Array<{art:string,p:number[][]}>,satz:string[],max?:number,schritte?:number,gruppe?:'pmm'|'p2'|'cmm'}} o */
export function loese({ N, w, h, start, satz, max = 6, schritte = 60000, gruppe = 'cmm', mische }) {
  const bilder = (p) => {
    const f = [(q) => q, (q) => [w - q[0], h - q[1]]];
    if (gruppe !== 'p2')
      f.push(
        (q) => [w - q[0], q[1]],
        (q) => [q[0], h - q[1]],
      );
    const g = gruppe === 'cmm' ? f.flatMap((k) => [k, (q) => plus(k(q), [w / 2, h / 2])]) : f;
    return g.map((k) => {
      let r = p.map(k);
      if (flaeche(r) < 0) r = r.reverse();
      return r;
    });
  };
  const inZelle = (p) => {
    const s = schwerpunkt(p);
    const dx = mod(s[0] + E, w) - E - s[0],
      dy = mod(s[1] + E, h) - E - s[1];
    return p.map((q) => [q[0] + dx, q[1] + dy]);
  };
  const key = (q) => {
    const r = (x, m) => {
      const v = Math.round(mod(x, m) * 1000);
      return v >= Math.round(m * 1000) ? 0 : v;
    };
    return r(q[0], w) + ',' + r(q[1], h);
  };
  const kk = (a, b) => key(mitte(a, b));
  const versatz = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) versatz.push([i * w, j * h]);
  const konflikt = (k, gesetzt) => {
    for (const g of gesetzt)
      for (const v of versatz) {
        const q = { ...g, s: plus(g.s, v) };
        if (laenge(minus(k.s, q.s)) > k.r + g.r - 1e-6) continue;
        if (laenge(minus(k.s, q.s)) < 1e-4 && g.p.length === k.p.length) {
          if (gleich(k, g, v)) return 'gleich';
        }
        q.p = g.p.map((x) => plus(x, v));
        q.i = g.i.map((x) => plus(x, v));
        if (ueberlappt(k, q)) return 'ja';
      }
    return '';
  };
  const gleich = (a, b, v) => a.p.every((x) => b.p.some((y) => laenge(minus(x, plus(y, v))) < 1e-3));
  const setze = (art, p, gesetzt, kanten) => {
    const neu = [];
    for (const b of bilder(p)) {
      const k = huelle(art, inZelle(b));
      const c = konflikt(k, [...gesetzt, ...neu]);
      if (c === 'ja') return null;
      if (c === 'gleich') continue;
      // eigene Wiederholung
      for (const v of versatz)
        if ((v[0] || v[1]) && ueberlappt(k, { ...k, s: plus(k.s, v), p: k.p.map((x) => plus(x, v)), i: k.i.map((x) => plus(x, v)) }))
          return null;
      neu.push(k);
    }
    const kn = new Map(kanten);
    for (const k of neu)
      for (let i = 0; i < k.p.length; i++) {
        const m = kk(k.p[i], k.p[(i + 1) % k.p.length]);
        kn.set(m, (kn.get(m) ?? 0) + 1);
        if (kn.get(m) > 2) return null;
      }
    return { gesetzt: [...gesetzt, ...neu], kanten: kn };
  };
  let z = { gesetzt: [], kanten: new Map() };
  for (const s of start) {
    z = setze(s.art, s.p, z.gesetzt, z.kanten);
    if (!z) return [];
  }
  const ziel = w * h,
    loesungen = [],
    gesehen = new Set();
  let n = 0;
  const min = satz.map((a) => SAETZE[N][a]);
  (function tief(z) {
    if (loesungen.length >= max || ++n > schritte) return;
    const A = z.gesetzt.reduce((s, k) => s + flaeche(k.p), 0);
    // offene Kante mit den meisten Zwängen: die mit der engsten Ecke; hier genügt die älteste
    let offen = null;
    for (const k of z.gesetzt) {
      for (let i = 0; i < k.p.length; i++)
        if (z.kanten.get(kk(k.p[i], k.p[(i + 1) % k.p.length])) === 1) {
          offen = [k.p[(i + 1) % k.p.length], k.p[i]];
          break;
        }
      if (offen) break;
    }
    if (!offen) {
      if (Math.abs(A - ziel) < 1e-3) {
        const sig = z.gesetzt
          .map((k) => k.art + key(k.s))
          .sort()
          .join('|');
        if (!gesehen.has(sig)) {
          gesehen.add(sig);
          loesungen.push(z.gesetzt.map((k) => ({ art: k.art, p: k.p })));
        }
      }
      return;
    }
    if (A > ziel + 1e-3) return;
    const w0 = Math.atan2(offen[1][1] - offen[0][1], offen[1][0] - offen[0][0]);
    const liste = satz.map((a, i) => [a, min[i]]);
    if (mische) liste.sort(() => mische() - 0.5);
    for (const [art, winkel] of liste) {
      const probiert = new Set();
      for (let r = 0; r < winkel.length; r++) {
        const wi = [...winkel.slice(r), ...winkel.slice(0, r)],
          sg = wi.join();
        if (probiert.has(sg)) continue;
        probiert.add(sg);
        const p = ausWinkeln(wi, offen[0], w0);
        const nz = setze(art, p, z.gesetzt, z.kanten);
        if (nz) tief(nz);
        if (loesungen.length >= max || n > schritte) return;
      }
    }
  })(z);
  return loesungen;
}
export const start = (art, n, m, dreh = 0) => ({ art, p: nEck(n, 1, m, dreh) });
