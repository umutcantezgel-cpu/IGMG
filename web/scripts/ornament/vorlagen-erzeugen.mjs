/** Erzeugt vorlagen.json (einmalig, Bauzeit): node vorlagen-erzeugen.mjs – alle Kanten haben die Länge 1. */
import fs from 'node:fs';
import { loese, start } from './fuellen.mjs';
import { flaeche } from './kern.mjs';
const g = Math.PI / 180,
  r2 = Math.SQRT2,
  r3 = Math.sqrt(3),
  phi = (1 + Math.sqrt(5)) / 2;
const D = 1 / Math.tan(18 * g); // Breite des Zehnecks über die Kanten = 3,0777
const W = 2 + r3; // Breite des Zwölfecks = 3,7321
const G10 = ['fuenfeck', 'sechseck', 'schleife', 'raute'],
  G10b = ['sechseck', 'schleife', 'fuenfeck'];
const k = 2 * Math.cos(54 * g); // 1,17557
const z10 = [start('zehneck', 10, [0, 0], 0)],
  z12 = [start('zwoelfeck', 12, [0, 0], 0)],
  z8 = [start('achteck', 8, [0, 0], 0)];
const L = [
  // Name, zulässige Kontaktwinkel (Grad), Aufgabe, gewünschte Zählung
  ['tuer72', [54, 60], { N: 10, w: D, h: D * Math.tan(72 * g), start: z10, satz: G10 }, { sechseck: 4, schleife: 4 }],
  ['feld36', [54, 63, 72], { N: 10, w: 2 * D * Math.cos(36 * g), h: 2 * D * Math.sin(36 * g), start: z10, satz: G10 }, { schleife: 2 }],
  ['feld54', [54, 60], { N: 10, w: k * (2 + phi), h: 1 + 3 * phi, start: z10, satz: G10b }, { sechseck: 2, schleife: 4 }],
  ['kranz36', [54, 72], { N: 10, w: 6.881909602, h: 5, start: z10, satz: G10b }, { schleife: 8, sechseck: 4 }],
  [
    'quadrat10',
    [54, 60],
    { N: 10, gruppe: 'pmm', w: 2 * D * Math.cos(36 * g), h: 5, start: z10, satz: G10b },
    { schleife: 5, sechseck: 5 },
  ],
  [
    'fuenfstern10',
    [54, 60],
    { N: 10, gruppe: 'pmm', w: 2 * D * Math.cos(36 * g), h: 5.618033989, start: z10, satz: G10 },
    { fuenfeck: 2, raute: 6 },
  ],
  ['acht', [56.25, 67.5], { N: 8, w: 2 + r2, h: 2 + r2, start: z8, satz: ['quadrat'] }, {}],
  ['achtband', [56.25, 67.5], { N: 8, gruppe: 'pmm', w: 1 + r2, h: 2 + r2, start: z8, satz: ['quadrat', 'sechseck'] }, {}],
  ['zwoelf3', [67.5, 75], { N: 12, w: W, h: W * r3, start: z12, satz: ['dreieck'] }, {}],
  ['zwoelf34', [67.5, 75], { N: 12, gruppe: 'pmm', w: W, h: W, start: z12, satz: ['dreieck', 'quadrat'] }, {}],
  ['zwoelf46', [52.5, 75], { N: 12, w: W + 1, h: (W + 1) * r3, start: z12, satz: ['quadrat', 'sechseck'] }, {}],
  [
    'sechs34',
    [67.5, 75],
    { N: 12, w: r3 + 1, h: (r3 + 1) * r3, start: [start('sechseck', 6, [0, 0], 0)], satz: ['quadrat', 'dreieck'] },
    {},
  ],
];
const aus = {};
for (const [name, winkel, o, soll] of L) {
  const l = loese({ max: 6, schritte: 6000, ...o }).filter((p) =>
    Object.entries(soll).every(([a, n]) => p.filter((q) => q.art === a).length === n),
  );
  if (!l.length) {
    console.log(name, 'KEINE LÖSUNG');
    continue;
  }
  const polys = l[0];
  // Prüfung 1: Flächensumme = Zelle; Prüfung 2: jede Kante genau zweimal
  const A = polys.reduce((s, q) => s + flaeche(q.p), 0),
    mod = (x, m) => ((x % m) + m) % m,
    kn = new Map();
  for (const q of polys)
    q.p.forEach((a, i) => {
      const b = q.p[(i + 1) % q.p.length];
      const f = (x, m) => {
        const v = Math.round(mod(x, m) * 1e3);
        return v >= Math.round(m * 1e3) ? 0 : v;
      };
      const s = f((a[0] + b[0]) / 2, o.w) + ',' + f((a[1] + b[1]) / 2, o.h);
      kn.set(s, (kn.get(s) ?? 0) + 1);
    });
  const ok = Math.abs(A - o.w * o.h) < 1e-6 && [...kn.values()].every((v) => v === 2);
  const zahl = {};
  polys.forEach((q) => (zahl[q.art] = (zahl[q.art] ?? 0) + 1));
  console.log(
    name.padEnd(13),
    `${o.w.toFixed(4)} × ${o.h.toFixed(4)}`,
    'h/b',
    (o.h / o.w).toFixed(4),
    JSON.stringify(zahl),
    'Flächenfehler',
    Math.abs(A - o.w * o.h).toExponential(1),
    'Kanten',
    kn.size,
    ok ? 'lückenlos' : 'FEHLER',
  );
  aus[name] = {
    name,
    N: o.N,
    w: o.w,
    h: o.h,
    winkel,
    polys: polys.map((q) => ({ art: q.art, p: q.p.map((x) => x.map((v) => +v.toFixed(6))) })),
  };
}
fs.writeFileSync(new URL('./vorlagen.json', import.meta.url), JSON.stringify(aus));
